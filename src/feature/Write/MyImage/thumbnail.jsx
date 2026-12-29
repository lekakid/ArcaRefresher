/**
 * 자짤 미리보기 캐시. 에디터, 설정, 게시물 화면이 함께 쓴다.
 * 캐시 키는 이미지 주소의 pathname, 값은 Blob이다.
 */
import { createCache } from 'store/cache';
import { downloadBlob } from 'func/http';
import { createThumbnail } from 'func/image';
import {
  createTable,
  getSignature,
  readArticleAddresses,
  sign,
  toUrl,
} from 'func/imageUrl';

import info from './info';

const REQUEST_TIMEOUT = 30 * 1000;
const MAX_JOBS = 2;
// 출처 게시물 요청을 시작하는 최소 간격
const ARTICLE_INTERVAL = 1000;
// 차단됐을 때 멈추는 시간. 연속으로 차단되면 두 배씩 늘린다.
const PAUSE_MIN = 60 * 1000;
const PAUSE_MAX = 10 * 60 * 1000;
const BLOCKED_STATUS = [403, 429, 503];
// 한 작업이 이만큼 거부되면 포기해, 계속 막히는 이미지 하나가 나머지를 멈추지 않게 한다.
const MAX_REFUSED = 3;

const cache = createCache(info.id);
// 게시물 경로 -> 서명 표
const tables = new Map();
// 게시물 경로 -> 읽는 중인 서명 표(Promise)
const loading = new Map();
// 만드는 중인 작업
const pending = new Map();
// 이 페이지에서 실패한 '이미지 + 게시물'
const failed = new Set();
const queue = [];
let running = 0;
let lastArticleRequest = 0;
let pausedUntil = 0;
let pauseTime = PAUSE_MIN;
// 차단 횟수. 요청을 시작할 때의 값과 비교해 같은 차단인지 구분한다.
let blockRound = 0;

const toKey = (url) => toUrl(url).pathname;

const isPaused = () => Date.now() < pausedUntil;
// refused는 멈춤을 기다리는 것이 아니라 직접 보낸 요청이 거부됐는지 여부
const blockedError = (refused = false) =>
  Object.assign(new Error('요청이 차단되었습니다.'), {
    blocked: true,
    temporary: true,
    refused,
  });

function block(round, retryAfter = 0) {
  const now = Date.now();
  // 함께 진행하던 요청이 같이 막힌 것은 한 번으로 센다.
  if (round === blockRound) {
    blockRound += 1;
    pausedUntil = now + pauseTime;
    pauseTime = Math.min(pauseTime * 2, PAUSE_MAX);
    console.warn('[MyImage] 요청이 차단되어 미리보기 생성을 잠시 멈춥니다.');
  }
  pausedUntil = Math.max(pausedUntil, now + Math.min(retryAfter, PAUSE_MAX));
}

function recover(round) {
  // 차단 전에 시작한 요청의 성공은 무시한다.
  if (round === blockRound) pauseTime = PAUSE_MIN;
}

// Retry-After(초 또는 HTTP 날짜)를 밀리초로 바꾼다. 없거나 잘못되면 0이다.
function parseRetryAfter(value) {
  if (!value) return 0;
  if (/^\d+$/.test(value)) return Number(value) * 1000;
  return Math.max(Date.parse(value) - Date.now(), 0) || 0;
}

// 취소되면 바로 던진다.
function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    signal?.throwIfAborted();
    let timer = null;
    const cancel = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    timer = setTimeout(() => {
      signal?.removeEventListener('abort', cancel);
      resolve();
    }, ms);
    signal?.addEventListener('abort', cancel, { once: true });
  });
}

// 같은 작업의 동시 요청은 하나로 합친다.
// 기다리는 쪽이 모두 취소해야 작업을 취소하며, 취소한 쪽은 바로 undefined를 받는다.
function once(id, job, signal) {
  if (signal?.aborted) return Promise.resolve(undefined);

  let task = pending.get(id);
  if (!task) {
    const created = { controller: new AbortController(), waiters: 0 };
    created.forget = () => {
      if (pending.get(id) === created) pending.delete(id);
    };
    created.promise = job(created.controller.signal).finally(created.forget);
    pending.set(id, created);
    task = created;
  }
  task.waiters += 1;
  if (!signal) return task.promise;

  return new Promise((resolve, reject) => {
    const cancel = () => {
      task.waiters -= 1;
      if (task.waiters === 0) {
        task.forget();
        task.controller.abort();
      }
      resolve(undefined);
    };
    signal.addEventListener('abort', cancel, { once: true });
    task.promise
      .finally(() => signal.removeEventListener('abort', cancel))
      .then(resolve, reject);
  });
}

// 작업 자리를 얻는다. 기다리는 중에 취소되면 대기열에서 빠진다.
function acquire(signal) {
  return new Promise((resolve, reject) => {
    signal?.throwIfAborted();
    if (running < MAX_JOBS) {
      running += 1;
      resolve();
      return;
    }

    let start = null;
    const cancel = () => {
      queue.splice(queue.indexOf(start), 1);
      reject(signal.reason);
    };
    start = () => {
      signal?.removeEventListener('abort', cancel);
      resolve();
    };
    queue.push(start);
    signal?.addEventListener('abort', cancel, { once: true });
  });
}

// 기다리는 작업이 있으면 자리를 그대로 넘긴다.
function release() {
  const next = queue.shift();
  if (next) next();
  else running -= 1;
}

// 자리를 얻어 실행한다. 차단되면 자리를 돌려주고 멈춤이 끝난 뒤 다시 시도한다.
async function limit(job, signal) {
  let refused = 0;
  for (;;) {
    while (isPaused()) await sleep(pausedUntil - Date.now(), signal);
    await acquire(signal);
    try {
      signal?.throwIfAborted();
      return await job();
    } catch (error) {
      if (!error.blocked) throw error;
      if (error.refused) refused += 1;
      if (refused >= MAX_REFUSED) throw error;
    } finally {
      release();
    }
  }
}

async function download(url, options) {
  const round = blockRound;
  try {
    const blob = await downloadBlob(url.href, options);
    recover(round);
    return blob;
  } catch (error) {
    // 주소를 다시 받다가 차단되거나 일시적으로 실패한 경우
    const { cause } = error;
    if (cause?.temporary) throw cause;

    const status = Number(/^HTTP (\d{3})/.exec(error.message)?.[1]);
    if (BLOCKED_STATUS.includes(status)) {
      block(round);
      throw blockedError(true);
    }
    // 4xx가 아니면 다음에 다시 시도할 수 있다.
    if (!(status >= 400 && status < 500)) error.temporary = true;
    throw error;
  }
}

async function build(key, url, options) {
  if (isPaused()) throw blockedError();
  const blob = await download(url, options);
  const thumbnail = await createThumbnail(blob);
  await cache.set(key, thumbnail);
  return thumbnail;
}

// 아카라이브 게시물 주소면 pathname, 아니면 null
function parseArticle(address) {
  try {
    const { origin, pathname } = new URL(address);
    return origin === 'https://arca.live' && /^\/b\/[^/]+\/\d+$/.test(pathname)
      ? pathname
      : null;
  } catch (_) {
    return null;
  }
}

/** 출처 게시물의 pathname. 출처가 없는 항목은 메모의 게시물 주소를 후보로 쓴다. */
export function findArticle({ source, memo }) {
  if (source) return parseArticle(source);
  const addresses = memo?.match(/https:\/\/arca\.live\/b\/\S+/g) ?? [];
  return addresses.map(parseArticle).find(Boolean);
}

// 서명 표를 읽어 기억한다. 차단되거나 일시적으로 실패하면 기억하지 않고 던진다.
async function loadTable(path) {
  const round = blockRound;
  let response;
  let table = new Map();
  try {
    response = await fetch(path, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT),
    });
    if (response.ok) {
      table = createTable(await readArticleAddresses(response));
    }
  } catch (error) {
    throw Object.assign(error, { temporary: true });
  }

  if (!response.ok) {
    const { status } = response;
    if (BLOCKED_STATUS.includes(status)) {
      block(round, parseRetryAfter(response.headers.get('retry-after')));
      throw blockedError(true);
    }
    const error = new Error(`HTTP ${status}`);
    if (!(status >= 400 && status < 500)) {
      throw Object.assign(error, { temporary: true });
    }
    console.warn('[MyImage] 출처 게시물을 읽지 못했습니다.', error);
  }

  tables.set(path, table);
  return table;
}

// 읽어 둔 표를 주고, 없거나 stale이면 간격을 지켜 게시물을 다시 읽는다.
// signal은 간격을 기다리는 것만 취소하며, 시작한 요청은 함께 쓰므로 중단하지 않는다.
async function getTable(path, stale, signal) {
  for (;;) {
    signal?.throwIfAborted();
    const table = tables.get(path);
    if (table && table !== stale) return table;
    if (loading.has(path)) return loading.get(path);
    if (isPaused()) throw blockedError();

    const wait = lastArticleRequest + ARTICLE_INTERVAL - Date.now();
    if (wait <= 0) break;
    await sleep(wait, signal);
  }

  lastArticleRequest = Date.now();
  const load = loadTable(path).finally(() => loading.delete(path));
  loading.set(path, load);
  return load;
}

// 게시물에 있는 이미지면 서명한 주소, 아니면 null. 서명이 만료됐으면 다시 받는다.
async function findSignedUrl(path, url, { reload = false, signal } = {}) {
  const stale = reload ? tables.get(path) : undefined;
  const signature = (await getTable(path, stale, signal)).get(toKey(url));
  if (!signature) return null;
  if (!reload && Number(signature.expires) * 1000 <= Date.now()) {
    return findSignedUrl(path, url, { reload: true, signal });
  }
  return sign(url, signature);
}

/**
 * 캐시에서 미리보기를 가져오고, 없으면 출처 게시물에서 만든다.
 * 요청이 차단되면 멈춤이 끝난 뒤 다시 시도하므로 오래 걸릴 수 있다.
 * @param {{url: string, memo?: string, source?: string}} item 자짤
 * @param {object} [options]
 * @param {AbortSignal} [options.signal] 취소하면 기다리지 않고 undefined를 준다.
 *   같은 작업을 기다리는 곳이 모두 취소하면 아직 시작하지 않은 요청은 하지 않는다.
 * @returns {Promise<{blob: Blob, source?: string}|undefined>}
 *   source는 메모의 게시물에서 이미지를 확인했을 때만 있다. 저장해 두면 된다.
 *   미리보기가 없거나, 만들지 못했거나, 취소하면 undefined다.
 */
export async function getThumbnail(item, { signal } = {}) {
  try {
    const key = toKey(item.url);
    const cached = await cache.get(key);
    if (cached) return { blob: cached };

    const path = findArticle(item);
    const id = `${key} ${path}`;
    if (!path || failed.has(id)) return undefined;

    const blob = await once(
      id,
      async (jobSignal) => {
        try {
          const result = await limit(async () => {
            const stored = await cache.get(key);
            if (stored) return stored;

            const url = await findSignedUrl(path, item.url, {
              signal: jobSignal,
            });
            jobSignal.throwIfAborted();
            if (!url) return undefined;
            return build(key, url, {
              refreshUrl: () => findSignedUrl(path, item.url, { reload: true }),
            });
          }, jobSignal);
          if (!result) failed.add(id);
          return result;
        } catch (error) {
          // 취소는 실패가 아니다.
          if (error === jobSignal.reason) return undefined;
          console.warn('[MyImage] 미리보기를 만들지 못했습니다.', error);
          if (!error.temporary) failed.add(id);
          return undefined;
        }
      },
      signal,
    );
    if (!blob) return undefined;

    return {
      blob,
      ...(!item.source && { source: `https://arca.live${path}` }),
    };
  } catch (error) {
    console.warn('[MyImage] 미리보기를 만들지 못했습니다.', error);
    return undefined;
  }
}

/**
 * 서명된 주소를 알 때 바로 미리보기를 만든다. 이미 있으면 만들지 않는다.
 * 요청이 차단된 동안에는 멈춤이 끝날 때까지 기다린다.
 * @param {string} url  저장된 자짤 주소
 * @param {string} src  서명된 이미지 주소
 * @returns {Promise<{blob: Blob, created: boolean}|undefined>}
 *   created는 이 호출이 새로 만들었을 때만 true다.
 */
export async function createFromSrc(url, src) {
  try {
    const key = toKey(url);
    const signed = toUrl(src);
    if (signed.pathname !== key || !getSignature(signed)) return undefined;

    let created = false;
    const blob = await once(
      key,
      async () =>
        (await cache.get(key)) ??
        limit(async () => {
          // 멈춘 동안 다른 곳에서 만들었을 수 있다.
          const stored = await cache.get(key);
          if (stored) return stored;

          const thumbnail = await build(key, signed);
          created = true;
          return thumbnail;
        }),
    );
    return blob && { blob, created };
  } catch (error) {
    console.warn('[MyImage] 미리보기를 만들지 못했습니다.', error);
    return undefined;
  }
}

/**
 * 어느 폴더에도 없는 자짤의 캐시를 지운다.
 * @param {() => Object} getImgList  현재 자짤 목록을 돌려주는 함수
 */
export async function pruneThumbnails(getImgList) {
  const keys = await cache.keys();
  // 그 사이에 추가한 자짤이 지워지지 않도록 키를 읽은 다음에 목록을 확인한다.
  const used = new Set(
    Object.values(getImgList())
      .flat()
      .map(({ url }) => toKey(url)),
  );
  await Promise.all(
    keys.filter((key) => !used.has(key)).map((key) => cache.delete(key)),
  );
}

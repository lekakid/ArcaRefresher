/**
 * 임시 저장한 글의 이미지 축소본 캐시.
 * 캐시 키는 이미지 주소의 pathname, 값은 Blob이다.
 */
import { downloadBlob } from 'func/download';
import {
  findPreviewBlob,
  registerPreview,
  showPreviews,
} from 'func/editorPreview';
import { createThumbnail } from 'func/image';
import { getSignature, toUrl } from 'func/imageUrl';
import { createCache } from 'store/cache';
import { isSaveBlocked } from 'store/storage';

import { getArticleContent } from './content';
import info from './info';

const MAX_JOBS = 2;
const ARCA_HOST = /(^|\.)(arca\.live|namu\.la)$/;

const cache = createCache(info.id);
// 만드는 중인 키
const pending = new Set();
// 이 페이지에서 실패한 키
const failed = new Set();
const queue = [];
let running = 0;
// 마지막으로 불러온 순번
let loadRound = 0;

// http(s) 주소가 아니면 null
function parseUrl(address) {
  try {
    const url = toUrl(address);
    return /^https?:$/.test(url.protocol) ? url : null;
  } catch (_) {
    return null;
  }
}

const isExpired = ({ expires }) => Number(expires) * 1000 <= Date.now();

/** 서명이 없거나 만료되어 깨져 보이는 주소인지 확인한다. */
export function isBrokenUrl(address) {
  const url = parseUrl(address);
  if (!url || !ARCA_HOST.test(url.hostname)) return false;
  const signature = getSignature(url);
  return !signature || isExpired(signature);
}

function canDownload(url) {
  const signature = getSignature(url);
  return !!signature && !isExpired(signature);
}

/** 캐시나 에디터 미리보기에 있는 Blob. 없으면 undefined */
export async function findImage(address) {
  const registered = findPreviewBlob(address);
  const url = parseUrl(address);
  if (!url) return registered;
  return (await cache.get(url.pathname)) ?? registered;
}

async function limit(job) {
  if (running >= MAX_JOBS) {
    await new Promise((resolve) => queue.push(resolve));
  } else {
    running += 1;
  }
  try {
    return await job();
  } finally {
    // 기다리는 작업이 있으면 자리를 그대로 넘긴다.
    const next = queue.shift();
    if (next) next();
    else running -= 1;
  }
}

async function store(address) {
  const url = parseUrl(address);
  if (!url) return;
  const key = url.pathname;
  if (pending.has(key) || failed.has(key)) return;

  pending.add(key);
  try {
    if (await cache.get(key)) return;

    // 서명 없는 자짤 등은 에디터에 보여준 미리보기를 쓴다.
    const registered = findPreviewBlob(address);
    if (registered) {
      await cache.set(key, registered);
      return;
    }
    if (!canDownload(url)) return;

    await limit(async () => {
      // 기다리는 동안 만료될 수 있다.
      if (!canDownload(url)) return;
      const blob = await downloadBlob(url.href);
      await cache.set(key, await createThumbnail(blob));
    });
  } catch (error) {
    failed.add(key);
    console.warn('[TemporarySave] 축소본을 만들지 못했습니다.', error);
  } finally {
    pending.delete(key);
  }
}

/** 본문 미디어 중 캐시에 없는 것의 축소본을 만든다. 기다리지 않는다. */
export function storeImages(media) {
  media.forEach(({ url }) => store(url));
}

/**
 * 불러온 글의 축소본을 에디터에 보여준다.
 * @returns {Promise<number>} 깨져 보일 이미지 수. 그 사이 다른 글을 불러왔으면 0
 */
export async function showImages(editor, media) {
  loadRound += 1;
  const round = loadRound;

  const found = await Promise.all(
    media.map(async ({ url }) => ({ url, blob: await findImage(url) })),
  );
  if (round !== loadRound) return 0;

  found.forEach(({ url, blob }) => {
    if (blob) registerPreview(url, blob);
  });
  showPreviews(editor);

  return found.filter(({ url, blob }) => !blob && isBrokenUrl(url)).length;
}

/**
 * 어느 글에도 없는 축소본을 지운다.
 * @param {() => Object} getArticleList  현재 임시 저장 목록을 돌려주는 함수
 */
export async function pruneImages(getArticleList) {
  // 저장이 막힌 탭의 목록은 최신이 아닐 수 있다.
  if (isSaveBlocked(info.id)) return;

  const keys = await cache.keys();
  if (keys.length === 0) return;
  // 그 사이에 저장한 글의 축소본이 지워지지 않도록 키를 읽은 다음에 목록을 확인한다.
  const used = new Set(
    Object.values(getArticleList()).flatMap((article) =>
      getArticleContent(article).media.map(
        ({ url }) => parseUrl(url)?.pathname,
      ),
    ),
  );
  await Promise.all(
    keys.filter((key) => !used.has(key)).map((key) => cache.delete(key)),
  );
}

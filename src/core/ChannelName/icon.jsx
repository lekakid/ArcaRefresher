/**
 * 채널 아이콘 캐시. 필요한 채널의 아이콘만 받는다.
 * `icon:{slug}`는 { path, blob }, `iconRetry:{slug}`는 다음에 받을 수 있는 시각이다.
 */
import { downloadBlob } from 'func/download';
import { getSignature } from 'func/imageUrl';

import { cache } from './cache';
import loadChannelList from './channelList';
import { readIcons } from './parse';

const ICON_PREFIX = 'icon:';
const PROBE_KEY = 'iconProbe';
const RETRY_INTERVAL = 60 * 60 * 1000;
const MISSING_INTERVAL = 24 * 60 * 60 * 1000;
const MAX_JOBS = 2;

const iconKey = (slug) => `${ICON_PREFIX}${slug}`;
const retryKey = (slug) => `iconRetry:${slug}`;

// 진행 중인 조회와 다운로드
const lookups = new Map();
const downloads = new Map();
const queue = [];
let running = 0;

// 같은 작업의 동시 요청은 하나로 합친다.
function once(pending, id, job) {
  if (!pending.has(id)) {
    pending.set(
      id,
      job().finally(() => pending.delete(id)),
    );
  }
  return pending.get(id);
}

async function limit(job) {
  while (running >= MAX_JOBS) {
    await new Promise((resolve) => queue.push(resolve));
  }
  running += 1;
  try {
    return await job();
  } finally {
    running -= 1;
    queue.shift()?.();
  }
}

// 아이콘을 받아 저장한다. 실패하면 던지고, 기존에 저장한 아이콘은 그대로 둔다.
function saveIcon(slug, url) {
  const path = url.pathname;
  return once(downloads, `${slug} ${path}`, async () => {
    const blob = await limit(() => downloadBlob(url.href));
    if (!blob?.type.startsWith('image/')) throw new Error('이미지가 아닙니다.');

    if (await cache.set(iconKey(slug), { path, blob })) {
      await cache.delete(retryKey(slug));
    }
    return blob;
  });
}

const isExpired = (url) =>
  Number(getSignature(url)?.expires) * 1000 <= Date.now();

async function fetchIcon(slug) {
  if (Date.now() < (await cache.get(retryKey(slug)))) return undefined;

  // 실패해도 페이지마다 요청하지 않도록 먼저 기록한다.
  // 기록할 수 없으면 요청하지 않는다.
  if (!(await cache.set(retryKey(slug), Date.now() + RETRY_INTERVAL)))
    return undefined;

  // 화면에 있는 주소를 쓸 수 있으면 목록을 요청하지 않는다.
  let url = readIcons(document).get(slug);
  if (!url || isExpired(url)) {
    const { icons } = await loadChannelList();
    url = icons.get(slug);
    if (!url) {
      await cache.set(retryKey(slug), Date.now() + MISSING_INTERVAL);
      return undefined;
    }
  }

  return saveIcon(slug, url);
}

/**
 * 채널 아이콘을 캐시에서 가져오고, 없으면 받아서 저장합니다. 던지지 않습니다.
 * @param {string} slug     채널 주소
 * @returns {Promise<Blob|undefined>}
 */
export function getChannelIcon(slug) {
  if (!slug) return Promise.resolve(undefined);

  return once(lookups, slug, async () => {
    const stored = await cache.get(iconKey(slug));
    return stored?.blob ?? fetchIcon(slug);
  }).catch((error) => {
    console.warn('[ChannelName] 채널 아이콘을 가져오지 못했습니다.', error);
    return undefined;
  });
}

/**
 * 방문한 채널의 아이콘이 저장한 것과 다르면 새로 받습니다. 던지지 않습니다.
 * @param {string} slug     현재 채널의 주소
 */
export async function collectIcon(slug) {
  try {
    const url = readIcons(document).get(slug);
    if (!url) return;

    const stored = await cache.get(iconKey(slug));
    if (stored?.path === url.pathname) return;

    // 캐시를 쓸 수 없으면 방문마다 받게 되므로 받지 않는다.
    if (!(await cache.set(PROBE_KEY, Date.now()))) return;

    await saveIcon(slug, url);
  } catch (error) {
    console.warn('[ChannelName] 채널 아이콘을 저장하지 못했습니다.', error);
  }
}

/**
 * 저장한 아이콘 중 바뀐 것만 새로 받습니다. 던지지 않습니다.
 * @param {Map<string, URL>} icons  채널 목록에서 읽은 아이콘 주소
 */
export async function updateIcons(icons) {
  try {
    const keys = await cache.keys();
    await Promise.all(
      keys
        .filter((key) => key.startsWith(ICON_PREFIX))
        .map(async (key) => {
          const slug = key.slice(ICON_PREFIX.length);
          const url = icons.get(slug);
          if (!url) return;

          const stored = await cache.get(key);
          if (stored?.path === url.pathname) return;

          await saveIcon(slug, url);
        })
        .map((job) =>
          job.catch((error) => {
            console.warn(
              '[ChannelName] 채널 아이콘을 갱신하지 못했습니다.',
              error,
            );
          }),
        ),
    );
  } catch (error) {
    console.warn('[ChannelName] 채널 아이콘을 갱신하지 못했습니다.', error);
  }
}

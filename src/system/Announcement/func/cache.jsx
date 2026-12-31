import { createCache } from 'store/cache';

import info from '../info';
import { parseNotices } from './notice';

const LIST_KEY = 'list';

const cache = createCache(info.id);

/**
 * 캐시의 공지 목록. 사이트 스크립트도 바꿀 수 있어 다시 검사합니다.
 * @return {Promise<?{etag: string, notices: Object[]}>} 없거나 깨졌으면 null
 */
export async function readCache() {
  const value = await cache.get(LIST_KEY);
  if (typeof value?.etag !== 'string') return null;

  try {
    const notices = parseNotices(value.notices);
    if (notices.length !== value.notices.length) return null;
    return { etag: value.etag, notices };
  } catch (_) {
    return null;
  }
}

export function writeCache({ etag, notices }) {
  return cache.set(LIST_KEY, { etag, notices });
}

export function deleteCache() {
  return cache.delete(LIST_KEY);
}

import { createCache } from 'store/cache';

import info from './info';
import { mergeNames } from './slice';

const NAMES_KEY = 'names';

export const cache = createCache(info.id);

// 이 페이지에서 새로 읽은 이름. 늦게 끝난 캐시 읽기가 덮지 않게 한다.
const freshNames = {};
// 캐시 쓰기는 차례로 실행해 갱신 유실을 막는다.
let writing = Promise.resolve();

function writeNames(names) {
  writing = writing
    .then(async () => {
      const stored = (await cache.get(NAMES_KEY)) ?? {};
      const changed = Object.entries(names).some(
        ([slug, name]) => !Object.hasOwn(stored, slug) || stored[slug] !== name,
      );
      if (changed) await cache.set(NAMES_KEY, { ...stored, ...names });
    })
    .catch((error) => {
      console.warn('[ChannelName] 채널 이름을 저장하지 못했습니다.', error);
    });
  return writing;
}

// 캐시에 저장된 이름을 스토어에 넣는다.
export async function loadNames(dispatch) {
  const stored = await cache.get(NAMES_KEY);
  dispatch(mergeNames({ ...stored, ...freshNames }));
}

// 새로 읽은 이름을 스토어와 캐시에 합친다.
export function addNames(dispatch, names) {
  if (Object.keys(names).length === 0) return Promise.resolve();

  Object.assign(freshNames, names);
  dispatch(mergeNames(names));
  return writeNames(names);
}

// 메모한 이용자의 마지막 닉네임. 탭마다 다를 수 있어 설정에 넣지 않고 캐시에 둔다.
import { createCache } from 'store/cache';
import { getValue } from 'store/storage';
import { isEqual } from 'store/sync/merge';

import info from './info';

const NICKS_KEY = 'nicks';
const cache = createCache(info.id);

// 캐시 쓰기는 차례로 실행해 갱신 유실을 막는다.
let writing = Promise.resolve();

const pickNicks = (entries) =>
  Object.fromEntries(
    entries.filter(([, nick]) => typeof nick === 'string' && nick !== ''),
  );

// 버전 1 설정의 백업에 남아 있는 닉네임
function readBackup() {
  try {
    const memo = getValue(`${info.id}_v1`)?.memo;
    return pickNicks(
      Object.entries(memo ?? {}).map(([uid, item]) => [uid, item?.nick]),
    );
  } catch (error) {
    console.warn('[Memo] 백업에서 닉네임을 읽지 못했습니다.', error);
    return {};
  }
}

// stored는 캐시에 저장된 값, nicks는 지금 사용할 값
async function load() {
  const stored = await cache.get(NICKS_KEY);
  return { stored, nicks: stored ?? readBackup() };
}

/**
 * 저장된 닉네임을 읽습니다. 던지지 않습니다.
 * @return {Promise<Object<string, string>>} uid별 닉네임
 */
export async function readNicks() {
  await writing;
  const { nicks } = await load();
  return nicks;
}

/**
 * 새로 읽은 닉네임을 합치고, 메모가 없는 이용자는 버립니다.
 * @param {Object<string, string>} found 이 페이지에서 읽은 uid별 닉네임
 * @param {Object} memo                  저장된 메모
 * @return {Promise<void>}
 */
export function updateNicks(found, memo) {
  writing = writing
    .then(async () => {
      const { stored, nicks } = await load();
      const next = pickNicks(
        Object.entries({ ...nicks, ...found }).filter(([uid]) =>
          Object.hasOwn(memo, uid),
        ),
      );
      if (isEqual(stored ?? {}, next)) return;

      await cache.set(NICKS_KEY, next);
    })
    .catch((error) => {
      console.warn('[Memo] 닉네임을 저장하지 못했습니다.', error);
    });
  return writing;
}

import { request } from 'func/http';
import { getValue } from 'store/storage';

import { NOTICE_URL, REQUEST_TIMEOUT } from '../constants';
import info from '../info';
import { $applyNotices, setLoaded } from '../slice';
import { selectStopped } from '../useStopped';
import { deleteCache, writeCache } from './cache';
import { parseNotices } from './notice';

async function fetchNotices(store, session) {
  // 저장이 중단된 탭은 다른 탭에서 동의가 풀린 것을 알 수 없어 저장값도 확인한다
  if (selectStopped(store.getState()) && getValue(info.id)?.consent !== true) {
    throw new Error('접속 정보 제공에 동의하지 않았습니다.');
  }

  // 목록 없이 ETag를 보내면 304를 받아 목록이 비게 된다
  const { loaded } = store.getState()[info.id];
  const response = await request(NOTICE_URL, {
    timeout: REQUEST_TIMEOUT,
    // 동의 화면에서 안내한 정보만 보낸다
    anonymous: true,
    ...(loaded?.etag && { headers: { 'If-None-Match': loaded.etag } }),
  });
  if (response.status === 304 && loaded) return;
  if (response.status !== 200) {
    throw new Error(`공지 요청 실패: ${response.status}`);
  }

  const notices = parseNotices(JSON.parse(response.responseText));
  const etag =
    response.responseHeaders.match(/^etag:[ \t]*(.*?)\s*$/im)?.[1] ?? '';
  const next = { etag, notices };

  // 응답이 오기 전이나 캐시에 쓰는 동안 동의가 풀렸으면 버린다
  const isValid = () => {
    const state = store.getState()[info.id];
    return state.session === session && state.storage.consent === true;
  };
  if (!isValid()) return;
  if (!selectStopped(store.getState())) {
    await writeCache(next);
    if (!isValid()) {
      await deleteCache();
      return;
    }
  }

  store.dispatch(setLoaded(next));
  if (selectStopped(store.getState())) return;

  const { storage } = store.getState()[info.id];
  const ids = notices.map(({ id }) => id);
  const pruned = storage.readIds.some((id) => !ids.includes(id));
  if (storage.etag === etag && !pruned) return;
  // 이용자가 바꾼 값이 아니므로 auto를 붙인다
  store.dispatch($applyNotices({ etag, ids, auto: true }));
}

let pending = null;

export function isRefreshing() {
  return !!pending;
}

/**
 * 공지를 받아 메모리와 캐시를 바꿉니다. 접속 정보 제공에 동의하지 않았으면 요청하지 않습니다.
 * 진행 중인 요청이 있으면 함께 씁니다.
 *
 * @param {Object} store Redux 스토어
 * @throws 요청에 실패했거나 받은 내용이 잘못됐을 때
 */
export default function refreshNotices(store) {
  const { storage, session } = store.getState()[info.id];
  if (storage.consent !== true) return Promise.resolve();
  if (pending?.session === session) return pending.promise;

  const promise = fetchNotices(store, session).finally(() => {
    if (pending?.promise === promise) pending = null;
  });
  pending = { session, promise };
  return promise;
}

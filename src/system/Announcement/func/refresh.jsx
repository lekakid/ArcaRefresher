import { request } from 'func/http';
import { isEqual } from 'store/sync/merge';

import { NOTICE_URL, REQUEST_TIMEOUT } from '../constants';
import info from '../info';
import { $setNotices } from '../slice';
import { parseNotices } from './notice';

/**
 * 공지를 받아 저장합니다.
 *
 * @param {Object}   store    Redux 스토어
 * @param {function} [accept] 응답이 온 시점에 저장해도 되는지 확인
 * @throws 요청에 실패했거나 받은 내용이 잘못됐을 때
 */
export default async function refreshNotices(store, accept = () => true) {
  const { etag } = store.getState()[info.id].storage;
  const response = await request(NOTICE_URL, {
    timeout: REQUEST_TIMEOUT,
    // 동의 창에서 안내한 정보만 보낸다
    anonymous: true,
    ...(etag && { headers: { 'If-None-Match': etag } }),
  });
  if (response.status === 304) return;
  if (response.status !== 200) {
    throw new Error(`공지 요청 실패: ${response.status}`);
  }

  const notices = parseNotices(JSON.parse(response.responseText));
  const nextEtag =
    response.responseHeaders.match(/^etag:[ \t]*(.*?)\s*$/im)?.[1] ?? '';
  if (!accept()) return;

  const current = store.getState()[info.id].storage;
  if (current.etag === nextEtag && isEqual(current.notices, notices)) return;
  // 이용자가 바꾼 값이 아니므로 auto를 붙인다
  store.dispatch($setNotices({ etag: nextEtag, notices, auto: true }));
}

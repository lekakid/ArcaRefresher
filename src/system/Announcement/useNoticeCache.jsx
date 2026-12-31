import { useEffect } from 'react';
import { useDispatch, useSelector, useStore } from 'react-redux';

import { deleteCache, readCache } from './func/cache';
import info from './info';
import {
  $dropLegacyNotices,
  clearLoaded,
  setCacheRead,
  setLoaded,
} from './slice';

/**
 * 메모리의 공지 목록을 캐시와 설정에 맞춥니다.
 *
 * @param {boolean} stopped 저장이 중단된 탭인지 여부
 */
export default function useNoticeCache(stopped) {
  const store = useStore();
  const dispatch = useDispatch();
  const receive = useSelector(
    (state) => state[info.id].storage.receive === true,
  );
  const etag = useSelector((state) => state[info.id].storage.etag);
  const legacy = useSelector((state) => 'notices' in state[info.id].storage);

  useEffect(() => {
    if (legacy && !stopped) dispatch($dropLegacyNotices({ auto: true }));
  }, [legacy, stopped, dispatch]);

  useEffect(() => {
    if (receive) return;

    dispatch(clearLoaded());
    dispatch(setCacheRead());
    if (!stopped) deleteCache();
  }, [receive, stopped, dispatch]);

  // etag가 달라지면 다른 탭이 캐시를 바꾼 것이다
  useEffect(() => {
    if (!receive) return;

    const { loaded, session } = store.getState()[info.id];
    if (loaded && loaded.etag === etag) return;

    readCache().then((value) => {
      const current = store.getState()[info.id];
      if (
        current.session === session &&
        value &&
        value.etag === current.storage.etag
      ) {
        dispatch(setLoaded(value));
      }
      dispatch(setCacheRead());
    });
  }, [receive, etag, store, dispatch]);
}

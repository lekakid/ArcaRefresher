import { useEffect } from 'react';
import { useStore } from 'react-redux';

import { CHECK_INTERVAL } from './constants';
import { getWaitTime, startCheck } from './func/checkRecord';
import refreshNotices, { isRefreshing } from './func/refresh';
import info from './info';
import { setCardReady } from './slice';

/**
 * 탭이 보이는 동안 주기적으로 공지를 확인합니다.
 *
 * @param {boolean} enabled 동의하고 알림을 켰으며 저장할 수 있고 캐시를 읽은 탭인지 여부
 */
export default function useAutoCheck(enabled) {
  const store = useStore();

  useEffect(() => {
    if (!enabled) return undefined;

    let timer;

    const check = async () => {
      const finish = startCheck(Date.now());
      try {
        await refreshNotices(store);
        finish(true);
      } catch (error) {
        finish(false);
        console.warn('[Announcement] 공지 확인 실패', error);
      } finally {
        store.dispatch(setCardReady());
      }
    };

    const schedule = () => {
      clearTimeout(timer);
      if (document.visibilityState !== 'visible') return;

      const empty = !store.getState()[info.id].loaded;
      const wait = getWaitTime(Date.now(), empty);
      if (wait === 0) check();
      else if (!isRefreshing()) store.dispatch(setCardReady());
      // 다른 탭이 성공해 간격이 줄 수 있으므로 길게 기다리지 않는다
      timer = setTimeout(schedule, Math.min(wait || Infinity, CHECK_INTERVAL));
    };

    document.addEventListener('visibilitychange', schedule);
    schedule();

    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [enabled, store]);
}

import { useEffect } from 'react';
import { useStore } from 'react-redux';

import { CHECK_INTERVAL } from './constants';
import { getWaitTime, startCheck } from './func/checkRecord';
import refreshNotices from './func/refresh';
import info from './info';

/**
 * 탭이 보이는 동안 주기적으로 공지를 확인합니다.
 *
 * @param {boolean} enabled 공지를 받기로 했고 저장할 수 있는 탭인지 여부
 */
export default function useAutoCheck(enabled) {
  const store = useStore();

  useEffect(() => {
    if (!enabled) return undefined;

    let active = true;
    let timer;

    const check = async () => {
      const finish = startCheck(Date.now());
      try {
        // 응답이 오기 전에 수신을 껐거나 저장이 중단됐으면 버린다
        await refreshNotices(
          store,
          () => active && store.getState()[info.id].storage.receive === true,
        );
        finish(true);
      } catch (error) {
        finish(false);
        console.warn('[Announcement] 공지 확인 실패', error);
      }
    };

    const schedule = () => {
      clearTimeout(timer);
      if (document.visibilityState !== 'visible') return;

      const wait = getWaitTime(Date.now());
      if (wait === 0) check();
      // 다른 탭이 성공해 간격이 줄 수 있으므로 길게 기다리지 않는다
      timer = setTimeout(schedule, Math.min(wait || Infinity, CHECK_INTERVAL));
    };

    document.addEventListener('visibilitychange', schedule);
    schedule();

    return () => {
      active = false;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [enabled, store]);
}

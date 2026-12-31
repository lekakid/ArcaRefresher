import { useEffect } from 'react';
import { useStore } from 'react-redux';

import { CHECK_INTERVAL, START_DELAY } from './constants';
import trySendReport from './func/send';

/**
 * 탭이 보이는 동안 주기적으로 확인해 하루 한 번 보냅니다.
 *
 * @param {boolean} enabled 보내기로 했고 저장할 수 있는 탭인지 여부
 */
export default function useReporter(enabled) {
  const store = useStore();

  useEffect(() => {
    if (!enabled) return undefined;

    let timer;
    const schedule = () => {
      clearTimeout(timer);
      if (document.visibilityState !== 'visible') return;

      trySendReport(store).catch((error) =>
        console.warn('[UsageStats] 사용 통계 전송 실패', error),
      );
      timer = setTimeout(schedule, CHECK_INTERVAL);
    };

    timer = setTimeout(() => {
      document.addEventListener('visibilitychange', schedule);
      schedule();
    }, START_DELAY);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [enabled, store]);
}

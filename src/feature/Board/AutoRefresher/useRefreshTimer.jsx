import { useCallback, useEffect, useRef, useState } from 'react';

import { createRefreshTimer } from './refreshTimer';

/**
 * 새로고침 타이머를 React에 연결합니다. enabled인 동안 타이머 하나를 유지합니다.
 *
 * @returns {{
 *   cycle: ?{
 *     id: number,
 *     delay: number,
 *     interval: number,
 *     progress: number,
 *     paused: boolean
 *   },
 *   notify: () => void,
 *   restart: () => void
 * }}
 */
export default function useRefreshTimer({
  enabled,
  connected,
  paused,
  refresh,
  isBusy,
}) {
  const [cycle, setCycle] = useState(null);
  const timerRef = useRef(null);
  const latest = useRef(null);

  // 아래 effect들보다 먼저 선언해야 항상 최신 값을 읽는다
  useEffect(() => {
    latest.current = { connected, paused, refresh, isBusy };
  });

  useEffect(() => {
    if (!enabled) return undefined;

    const timer = createRefreshTimer({
      connected: latest.current.connected,
      paused: latest.current.paused,
      refresh: () => latest.current.refresh(),
      isBusy: () => latest.current.isBusy(),
      onCycle: setCycle,
    });
    timerRef.current = timer;
    timer.start();

    return () => {
      timer.dispose();
      timerRef.current = null;
    };
  }, [enabled]);

  useEffect(() => {
    timerRef.current?.setConnected(connected);
  }, [connected]);

  useEffect(() => {
    timerRef.current?.setPaused(paused);
  }, [paused]);

  const notify = useCallback(() => timerRef.current?.notify(), []);

  const restart = useCallback(
    (hiddenMs) => timerRef.current?.restart(hiddenMs),
    [],
  );

  return { cycle, notify, restart };
}

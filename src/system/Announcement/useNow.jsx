import { useEffect, useState } from 'react';

const TICK = 15 * 1000;

/** 공지의 시작과 종료를 반영할 현재 시각 */
export default function useNow() {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const update = () => setNow(Date.now());
    const timer = setInterval(update, TICK);
    document.addEventListener('visibilitychange', update);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  return now;
}

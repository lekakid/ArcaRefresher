import { useCallback, useEffect, useRef, useState } from 'react';

import { getErrorMessage } from '../../SettingSync/ConfigMenu/messages';

/**
 * 데이터 관리 화면의 작업을 한 번에 하나만 실행합니다.
 * 설정 창을 닫거나 화면이 사라지면 중단합니다.
 */
export default function useTask(open) {
  const [busy, setBusy] = useState(null);
  // { area: 'drive'|'file', severity, message }
  const [notice, setNotice] = useState(null);
  const mounted = useRef(true);
  const taskRef = useRef(null);

  // 설정 창은 닫아도 마운트된 채라 열림 상태를 따로 확인한다
  useEffect(() => {
    if (!open) taskRef.current?.abort();
  }, [open]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      taskRef.current?.abort();
    };
  }, []);

  const runTask = useCallback(async (name, area, task) => {
    if (taskRef.current) return;
    const controller = new AbortController();
    taskRef.current = controller;
    setBusy(name);
    setNotice(null);

    try {
      await task(controller.signal);
    } catch (error) {
      // 취소는 알리지 않는다
      if (!controller.signal.aborted && error?.code !== 'aborted') {
        if (!error?.code) console.error('[DataManagement]', error);
        if (mounted.current) {
          setNotice({
            area,
            severity: 'error',
            message: getErrorMessage(error),
          });
        }
      }
    }

    taskRef.current = null;
    if (mounted.current) setBusy(null);
  }, []);

  return { busy, notice, setNotice, runTask };
}

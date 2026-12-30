import { useCallback, useRef, useState } from 'react';

/**
 * 창을 띄우고 답을 기다립니다. signal이 중단되면 창을 닫고 null(취소)을 돌려줍니다.
 * @return {[function, ({id: number, props: object, done: function}|null)]}
 */
export default function useAsk() {
  const [request, setRequest] = useState(null);
  const count = useRef(0);

  const ask = useCallback(
    (props, signal) =>
      new Promise((resolve) => {
        if (signal.aborted) {
          resolve(null);
          return;
        }

        let onAbort;
        const done = (value) => {
          signal.removeEventListener('abort', onAbort);
          setRequest(null);
          resolve(value);
        };
        onAbort = () => done(null);
        signal.addEventListener('abort', onAbort);
        count.current += 1;
        setRequest({ id: count.current, props, done });
      }),
    [],
  );

  return [ask, request];
}

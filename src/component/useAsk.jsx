import { useCallback, useRef, useState } from 'react';

/**
 * 창을 띄우고 답을 기다립니다. 창 컴포넌트는 open, onDone과 질문할 때 넘긴 props를 받습니다.
 * signal이 중단되거나 답하기 전에 다시 물으면 앞 질문은 null(취소)로 끝납니다.
 *
 * @param {React.ComponentType} DialogComponent 질문을 보여줄 창 컴포넌트
 * @return {[function(object, AbortSignal=): Promise<any>, React.ReactNode]}
 *  [질문 함수, 화면에 함께 그릴 창]
 */
export default function useAsk(DialogComponent) {
  const [request, setRequest] = useState(null);
  const count = useRef(0);
  const pending = useRef(null);

  const ask = useCallback(
    (props, signal) =>
      new Promise((resolve) => {
        if (signal?.aborted) {
          resolve(null);
          return;
        }
        pending.current?.(null);

        count.current += 1;
        const id = count.current;
        let finished = false;
        let onAbort;
        const done = (value) => {
          // 끝난 질문의 창이 뒤늦게 답해도 새 질문에는 영향이 없어야 한다
          if (finished) return;
          finished = true;
          signal?.removeEventListener('abort', onAbort);
          pending.current = null;
          // 닫히는 동안에도 내용이 보이도록 props는 남긴다
          setRequest((prev) =>
            prev?.id === id ? { ...prev, open: false } : prev,
          );
          resolve(value);
        };
        onAbort = () => done(null);
        signal?.addEventListener('abort', onAbort);
        pending.current = done;
        setRequest({ id, props, open: true, done });
      }),
    [],
  );

  const dialog = request && (
    <DialogComponent
      key={request.id}
      {...request.props}
      open={request.open}
      onDone={request.done}
    />
  );

  return [ask, dialog];
}

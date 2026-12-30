import { useEffect, useLayoutEffect, useRef } from 'react';

import { addHandler } from '../handlerStore';

/**
 * ShortKey.jsx에 선언한 동작에 실행할 함수를 연결합니다.
 * @param {string}    id          기능의 id
 * @param {string}    action      선언한 action 이름
 * @param {function}  [handler]   keydown 이벤트를 받는 함수. 비어있으면 등록하지 않습니다.
 */
export default function useShortKey(id, action, handler) {
  const handlerRef = useRef(handler);
  useLayoutEffect(() => {
    handlerRef.current = handler;
  });

  const registered = !!handler;
  useEffect(() => {
    if (!registered) return undefined;

    return addHandler(`${id}/${action}`, (e) => handlerRef.current?.(e));
  }, [id, action, registered]);
}

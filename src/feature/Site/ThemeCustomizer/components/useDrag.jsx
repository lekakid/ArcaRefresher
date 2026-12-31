import { useEffect, useRef, useState } from 'react';

const clamp = (value, max) => Math.min(Math.max(value, 0), Math.max(max, 0));

/**
 * 머리글을 끌어 창을 옮깁니다.
 * @param {boolean} enabled
 * @return {{position: ?{left: number, top: number}, handlers: Object}}
 */
export default function useDrag(enabled, panelRef) {
  const [position, setPosition] = useState(null);
  const offset = useRef(null);

  // 화면이 줄어 창이 밖으로 나가지 않게 처음 자리로 돌린다.
  useEffect(() => {
    const reset = () => setPosition(null);
    window.addEventListener('resize', reset);
    return () => window.removeEventListener('resize', reset);
  }, []);

  const handlers = {
    onPointerDown: (e) => {
      // 버튼과 목록(Portal)에서 시작한 것은 옮기지 않는다.
      if (!enabled || e.button !== 0) return;
      if (!e.currentTarget.contains(e.target)) return;
      if (e.target.closest('button')) return;

      const rect = panelRef.current.getBoundingClientRect();
      offset.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e) => {
      if (!offset.current) return;

      const { offsetWidth, offsetHeight } = panelRef.current;
      setPosition({
        left: clamp(
          e.clientX - offset.current.x,
          document.documentElement.clientWidth - offsetWidth,
        ),
        top: clamp(
          e.clientY - offset.current.y,
          window.innerHeight - offsetHeight,
        ),
      });
    },
    onLostPointerCapture: () => {
      offset.current = null;
    },
  };

  return { position: enabled ? position : null, handlers };
}

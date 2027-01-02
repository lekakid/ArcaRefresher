import { useEffect, useLayoutEffect, useRef } from 'react';

const EDGE = 48;
// data-no-drag가 붙은 영역에서는 끌기를 시작하지 않는다.
const canDrag = (target) =>
  target.closest('.gallery-pic') && !target.closest('[data-no-drag]');

/**
 * 이미지 목록에서 끌어서 범위를 선택한다.
 * 마우스는 바로 끌고, 터치는 길게 누른 뒤 민다.
 * @param {HTMLElement|null} grid 스크롤되는 이미지 목록
 * @param {Set<string>} selection 선택한 카드의 data-key
 */
export default function useDragSelect(grid, selection, setSelection) {
  const selectionRef = useRef(selection);

  useLayoutEffect(() => {
    selectionRef.current = selection;
  }, [selection]);

  useEffect(() => {
    if (!grid) return undefined;

    const controller = new AbortController();
    const { signal } = controller;
    let touch = null;
    let stopMouse = null;
    let timer = 0;
    let startX = 0;
    let startY = 0;
    let suppressTimer = 0;

    // 끈 직후의 click이 선택을 뒤집거나 메모 편집을 열지 않게 함
    const block = (e) => {
      e.preventDefault();
      e.stopPropagation();
    };
    const unblock = () => {
      clearTimeout(suppressTimer);
      window.removeEventListener('click', block, true);
    };
    const suppressClick = () => {
      unblock();
      window.addEventListener('click', block, true);
      suppressTimer = setTimeout(unblock, 50);
    };

    const begin = (x0, y0) => {
      const base = new Set(selectionRef.current);
      const top0 = grid.scrollTop;
      const items = [...grid.querySelectorAll('.gallery-pic')].map(
        (element) => {
          const rect = element.getBoundingClientRect();
          return {
            key: element.dataset.key,
            left: rect.left,
            right: rect.right,
            top: rect.top + top0,
            bottom: rect.bottom + top0,
          };
        },
      );
      const anchor = items.findIndex(
        (item) =>
          x0 >= item.left &&
          x0 <= item.right &&
          y0 + top0 >= item.top &&
          y0 + top0 <= item.bottom,
      );
      if (anchor < 0) return null;

      // 이미 선택된 이미지에서 시작하면 범위를 해제
      const remove = base.has(items[anchor].key);
      let x = x0;
      let y = y0;
      let range = '';
      let frame = 0;

      const apply = () => {
        const bounds = grid.getBoundingClientRect();
        const contentY =
          Math.max(bounds.top, Math.min(bounds.bottom, y)) + grid.scrollTop;
        const last = Math.max(
          0,
          items.findLastIndex(
            (item) =>
              item.bottom < contentY ||
              (item.top <= contentY && item.left <= x),
          ),
        );
        const from = Math.min(anchor, last);
        const to = Math.max(anchor, last);
        if (range === `${from}:${to}`) return;
        range = `${from}:${to}`;

        const next = new Set(base);
        items.slice(from, to + 1).forEach(({ key }) => {
          if (remove) next.delete(key);
          else next.add(key);
        });
        setSelection(next);
      };

      // 위아래 끝에 가까울수록 빠르게 스크롤
      const tick = () => {
        const bounds = grid.getBoundingClientRect();
        const speed = (distance) =>
          Math.min(16, Math.ceil((EDGE - distance) / 3));
        let delta = 0;
        if (y < bounds.top + EDGE) delta = -speed(y - bounds.top);
        else if (y > bounds.bottom - EDGE) delta = speed(bounds.bottom - y);
        if (delta) {
          const prev = grid.scrollTop;
          grid.scrollTop += delta;
          if (grid.scrollTop !== prev) apply();
        }
        frame = requestAnimationFrame(tick);
      };

      apply();
      frame = requestAnimationFrame(tick);

      return {
        move(nextX, nextY) {
          x = nextX;
          y = nextY;
          apply();
        },
        end(save) {
          cancelAnimationFrame(frame);
          if (!save) setSelection(base);
          suppressClick();
        },
      };
    };

    // 마우스: 6px 이상 끌면 시작
    const handlePointerDown = (e) => {
      if (e.pointerType !== 'mouse' || e.button || !canDrag(e.target)) return;
      // 스크롤바
      if (e.clientX - grid.getBoundingClientRect().left > grid.clientWidth) {
        return;
      }
      stopMouse?.(true);

      const { clientX: x, clientY: y } = e;
      const listeners = new AbortController();
      let session = null;

      const stop = (save) => {
        listeners.abort();
        stopMouse = null;
        session?.end(save);
      };
      stopMouse = stop;

      const options = { signal: listeners.signal };
      window.addEventListener(
        'pointermove',
        (event) => {
          // 창 밖에서 버튼을 뗀 경우
          if (!(event.buttons & 1)) {
            stop(true);
            return;
          }
          if (!session) {
            if (Math.hypot(event.clientX - x, event.clientY - y) < 6) return;
            session = begin(x, y);
            if (!session) {
              stop(false);
              return;
            }
          }
          session.move(event.clientX, event.clientY);
        },
        options,
      );
      window.addEventListener('pointerup', () => stop(true), options);
      window.addEventListener('pointercancel', () => stop(false), options);
      window.addEventListener(
        'keydown',
        (event) => {
          if (event.key !== 'Escape' || !session) return;
          // 다이얼로그는 닫지 않음
          event.preventDefault();
          event.stopPropagation();
          stop(false);
          // 버튼을 뗄 때 생기는 click도 무시
          window.addEventListener('pointerup', suppressClick, {
            capture: true,
            once: true,
            signal,
          });
        },
        { ...options, capture: true },
      );
    };

    // 터치: 400ms 누르면 시작. 그 전에 움직이면 평소처럼 스크롤
    const endTouch = (save) => {
      clearTimeout(timer);
      timer = 0;
      touch?.end(save);
      touch = null;
    };

    grid.addEventListener('pointerdown', handlePointerDown, { signal });
    grid.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length > 1) {
          endTouch(false);
          return;
        }
        if (!canDrag(e.target)) return;
        endTouch(false);
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        timer = setTimeout(() => {
          timer = 0;
          touch = begin(startX, startY);
        }, 400);
      },
      { signal, passive: true },
    );
    grid.addEventListener(
      'touchmove',
      (e) => {
        const { clientX, clientY } = e.touches[0];
        if (touch) {
          e.preventDefault();
          touch.move(clientX, clientY);
          return;
        }
        if (timer && Math.hypot(clientX - startX, clientY - startY) > 10) {
          endTouch(false);
        }
      },
      { signal, passive: false },
    );
    grid.addEventListener(
      'touchend',
      (e) => {
        if (touch) e.preventDefault();
        endTouch(true);
      },
      { signal, passive: false },
    );
    grid.addEventListener('touchcancel', () => endTouch(false), { signal });
    grid.addEventListener(
      'contextmenu',
      (e) => {
        if (touch || timer) e.preventDefault();
      },
      { signal },
    );
    grid.addEventListener('dragstart', (e) => e.preventDefault(), { signal });

    return () => {
      stopMouse?.(true);
      endTouch(true);
      unblock();
      controller.abort();
    };
  }, [grid, setSelection]);
}

import { useLayoutEffect, useRef } from 'react';
import { flushSync } from 'react-dom';

const EDGE = 40;
const TIMING = { duration: 200, easing: 'cubic-bezier(.2,0,0,1)' };

/** 정렬할 목록에 적용하는 스타일 */
export const folderSortSx = {
  '&[data-sorting] *': { cursor: 'grabbing !important' },
  '&[data-sorting]': { userSelect: 'none' },
  '&[data-sorting] [data-folder]': {
    transition: 'transform .2s cubic-bezier(.2,0,0,1)',
  },
  '& [data-folder][data-dragging]': {
    zIndex: 2,
    bgcolor: 'background.paper',
    boxShadow: '0 2px 8px #0006',
    transition: 'none',
  },
  '@media (prefers-reduced-motion: reduce)': {
    '&[data-sorting] [data-folder]': { transition: 'none' },
  },
};

const rowsOf = (list) => [...list.querySelectorAll('[data-folder]')];

const reducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// 끄는 줄이 다른 줄을 가리도록 목록이 놓인 창과 같은 배경을 씌움
const liftedStyle = (list) => {
  const style = getComputedStyle(list.closest('.MuiPaper-root'));
  return {
    zIndex: 2,
    backgroundColor: style.backgroundColor,
    backgroundImage: style.backgroundImage,
    boxShadow: '0 2px 8px #0006',
  };
};

// change를 실행한 뒤 각 줄을 이전 위치에서 새 위치로 미끄러뜨림
function slide(list, change, lifted) {
  const before = new Map(
    rowsOf(list).map((row) => [
      row.dataset.folder,
      row.getBoundingClientRect().top,
    ]),
  );
  change();
  if (reducedMotion()) return;

  rowsOf(list).forEach((row) => {
    row.getAnimations().forEach((animation) => animation.cancel());
    const prevTop = before.get(row.dataset.folder);
    if (prevTop === undefined) return;
    const delta = prevTop - row.getBoundingClientRect().top;
    const isLifted = row.dataset.folder === lifted;
    if (!delta && !isLifted) return;

    const up = isLifted ? liftedStyle(list) : {};
    row.animate(
      [
        { ...up, transform: `translateY(${delta}px)` },
        {
          ...up,
          ...(isLifted && { boxShadow: '0 0 0 #0000' }),
          transform: 'none',
        },
      ],
      TIMING,
    );
  });
}

function moveItem(list, from, to) {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

/**
 * 폴더 순서를 끌기와 위/아래 화살표로 바꾼다.
 * 끄는 동안에는 다시 렌더링하지 않고 style만 바꾼다.
 *
 * 줄에는 `data-folder={이름}`, 손잡이에는 `data-grip`이 있어야 하고,
 * 목록에는 `folderSortSx`를 적용한다. 목록은 `position: relative`인 스크롤 영역이어야 한다.
 */
export default function useFolderSort({
  listRef,
  names,
  open,
  editing,
  onCancelEdit,
  onReorder,
}) {
  const session = useRef(null);

  // 끄는 중에 목록이 바뀌거나 메뉴가 닫히면 취소
  const namesKey = names.join('/');
  useLayoutEffect(() => () => session.current?.abort(), [namesKey, open]);

  const onPointerDown = (e, name) => {
    if (e.button || session.current) return;
    e.preventDefault();
    if (editing) {
      onCancelEdit();
      return;
    }

    const list = listRef.current;
    const row = e.currentTarget.closest('[data-folder]');
    const rows = rowsOf(list);
    const from = rows.indexOf(row);
    const height = row.offsetHeight;
    const startY = e.clientY;
    const startScroll = list.scrollTop;
    const { pointerId } = e;
    const listeners = new AbortController();
    const { signal } = listeners;
    let y = startY;
    let to = from;
    let frame = 0;

    const place = () => {
      const delta = Math.max(
        -from * height,
        Math.min(
          (rows.length - 1 - from) * height,
          y - startY + list.scrollTop - startScroll,
        ),
      );
      row.style.transform = `translateY(${delta}px)`;

      const next = from + Math.round(delta / height);
      if (next === to) return;
      to = next;
      rows.forEach((other, i) => {
        if (other === row) return;
        let shift = 0;
        if (i > from && i <= to) shift = -height;
        else if (i < from && i >= to) shift = height;
        other.style.transform = shift ? `translateY(${shift}px)` : '';
      });
    };

    const tick = () => {
      const bounds = list.getBoundingClientRect();
      const speed = (distance) =>
        Math.min(10, Math.ceil((EDGE - distance) / 4));
      let delta = 0;
      if (y < bounds.top + EDGE) delta = -speed(y - bounds.top);
      else if (y > bounds.bottom - EDGE) delta = speed(bounds.bottom - y);
      if (delta) {
        const prev = list.scrollTop;
        list.scrollTop += delta;
        if (list.scrollTop !== prev) place();
      }
      frame = requestAnimationFrame(tick);
    };

    const abort = () => {
      session.current = null;
      cancelAnimationFrame(frame);
      listeners.abort();
      list.removeAttribute('data-sorting');
      row.removeAttribute('data-dragging');
      row.style.backgroundImage = '';
      rows.forEach((other) => {
        other.style.transform = '';
      });
    };

    const end = (save) => {
      slide(
        list,
        () => {
          abort();
          if (!save || to === from) return;
          const order = moveItem(
            rows.map((other) => other.dataset.folder),
            from,
            to,
          );
          flushSync(() => onReorder(order));
        },
        name,
      );
    };

    session.current = { abort };
    list.setAttribute('data-sorting', '');
    row.setAttribute('data-dragging', '');
    row.style.backgroundImage = liftedStyle(list).backgroundImage;

    window.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerId !== pointerId) return;
        y = event.clientY;
        place();
      },
      { signal },
    );
    window.addEventListener(
      'pointerup',
      (event) => {
        if (event.pointerId === pointerId) end(true);
      },
      { signal },
    );
    window.addEventListener(
      'pointercancel',
      (event) => {
        if (event.pointerId === pointerId) end(false);
      },
      { signal },
    );
    window.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Escape') return;
        // 메뉴와 다이얼로그는 닫지 않음
        event.preventDefault();
        event.stopPropagation();
        end(false);
      },
      { signal, capture: true },
    );
    list.addEventListener('scroll', place, { signal });
    frame = requestAnimationFrame(tick);
  };

  const onKeyDown = (e, name) => {
    const step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    if (session.current) return;

    const from = names.indexOf(name);
    const to = from + step;
    if (to < 0 || to >= names.length) return;

    const list = listRef.current;
    slide(list, () => flushSync(() => onReorder(moveItem(names, from, to))));

    const row = rowsOf(list).find((item) => item.dataset.folder === name);
    if (!row) return;
    row.querySelector('[data-grip]').focus({ preventScroll: true });
    // 애니메이션 중의 위치가 아닌 새 자리를 기준으로 스크롤
    list.scrollTop = Math.max(
      row.offsetTop + row.offsetHeight - list.clientHeight,
      Math.min(list.scrollTop, row.offsetTop),
    );
  };

  return { onPointerDown, onKeyDown };
}

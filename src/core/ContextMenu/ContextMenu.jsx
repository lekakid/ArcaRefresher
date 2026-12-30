import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { List, Menu, MenuItem } from '@mui/material';

import { ModuleLoadBoundary } from 'core/ModuleLoadBoundary';

import { MenuContext } from './hooks/useContextMenu';
import info from './info';
import { getInteractionType } from './interactionType';
import { setOpen } from './slice';

const contextMenuInfos = import.meta.glob(
  ['/src/feature/*/*/ContextMenu/index.jsx', '!/src/feature/_*/**'],
  { eager: true, import: 'default' },
);
const menuList = Object.values(contextMenuInfos).sort(
  (a, b) => a.order - b.order,
);

function getKeyCombine(event) {
  let combine = '';

  if (event.ctrlKey) combine += 'c';
  if (event.shiftKey) combine += 's';
  combine += 'r';

  return combine;
}

// 메뉴 항목의 단축키로 쓸 수 있는 키
const SHORT_KEY_CODE = /^(Key[A-Z]|Digit[0-9])$/;

// 메뉴를 연 자리를 다시 우클릭한 것으로 볼 거리(px)
const SAME_POSITION_RANGE = 10;

function ContextMenu() {
  const dispatch = useDispatch();
  const interactionType = useSelector((state) =>
    getInteractionType(state[info.id].storage.interactionType),
  );
  const { mousePos, triggerList } = useSelector((state) => state[info.id]);

  const gestureRef = useRef({ right: false, count: 0 });
  const menuRef = useRef(null);
  // 메뉴를 연 좌표. 닫혀 있으면 null
  const openPosRef = useRef(null);
  const [hitTable, setHitTable] = useState({});

  useEffect(() => {
    const handleDown = ({ button }) => {
      if (button === 2) {
        gestureRef.current.right = true;
        dispatch(setOpen(null));
      }
    };
    const handleUp = ({ button }) => {
      if (button === 2) gestureRef.current.right = false;
    };
    const handleMove = () => {
      if (gestureRef.current.right) gestureRef.current.count += 1;
    };
    const handleScroll = () => {
      openPosRef.current = null;
      dispatch(setOpen(null));
    };
    const handleContext = (e) => {
      const { clientX, clientY } = e;
      const { count: trackCount } = gestureRef.current;
      gestureRef.current.count = 0;
      const openPos = openPosRef.current;
      openPosRef.current = null;

      // 오른쪽 클릭만으로 동작하는 상태에서 메뉴를 연 자리를 다시 클릭한 경우
      if (
        interactionType === 'r' &&
        openPos &&
        Math.hypot(clientX - openPos[0], clientY - openPos[1]) <=
          SAME_POSITION_RANGE
      ) {
        return;
      }
      // 오른쪽 클릭 제스쳐 사용 시
      if (trackCount > 20) return;
      // 조합이 안 맞는 경우
      if (getKeyCombine(e) !== interactionType) return;

      try {
        // 열린 메뉴에 가려져 있으면 메뉴 뒤의 요소를 대상으로 한다.
        const menu = menuRef.current;
        const clicked = menu?.contains(e.target)
          ? document
              .elementsFromPoint(clientX, clientY)
              .find((element) => !menu.contains(element))
          : e.target;
        if (!clicked) return;

        let triggered = false;
        const entries = triggerList.map(({ key, selector }) => {
          const target = clicked.closest(selector);

          if (target) triggered = true;
          return [key, target];
        });

        if (!triggered) return;

        e.preventDefault();
        openPosRef.current = [clientX, clientY];
        setHitTable(Object.fromEntries(entries));
        dispatch(setOpen([clientX, clientY]));
      } catch (_) {
        /* empty */
      }
    };

    document.addEventListener('mousedown', handleDown);
    document.addEventListener('mouseup', handleUp);
    document.addEventListener('mousemove', handleMove);
    document.addEventListener('scroll', handleScroll);
    document.addEventListener('contextmenu', handleContext);
    return () => {
      document.removeEventListener('mousedown', handleDown);
      document.removeEventListener('mouseup', handleUp);
      document.removeEventListener('mousemove', handleMove);
      document.removeEventListener('scroll', handleScroll);
      document.removeEventListener('contextmenu', handleContext);
    };
  }, [interactionType, triggerList, dispatch]);

  const handleClose = useCallback(() => {
    openPosRef.current = null;
    dispatch(setOpen(null));
  }, [dispatch]);

  const handleKeyDown = (e) => {
    if (!mousePos) return;
    // 메뉴 항목에서 연 창은 포털이어도 React 이벤트가 여기까지 올라온다.
    // 실제 DOM 안에서 발생한 입력만 처리한다.
    if (!e.currentTarget.contains(e.target)) return;
    // 방향키, Enter, Escape, Tab 등은 MUI에 맡긴다.
    if (!SHORT_KEY_CODE.test(e.code)) return;

    // 사이트의 단축키와 메뉴의 글자 탐색이 함께 실행되지 않게 한다.
    e.stopPropagation();

    if (e.ctrlKey || e.altKey || e.shiftKey || e.metaKey) return;

    const item = e.currentTarget.querySelector(`[data-shortkey="${e.code}"]`);
    if (!item) return;

    // 동작으로 열린 창의 입력칸에 글자가 입력되지 않게 한다.
    e.preventDefault();
    if (!e.repeat) item.click();
  };

  const [left, top] = mousePos || [0, 0];

  return (
    <Menu
      ref={menuRef}
      keepMounted
      disableScrollLock
      disableRestoreFocus
      anchorReference="anchorPosition"
      anchorPosition={{ top, left }}
      slotProps={{
        list: { disablePadding: true },
      }}
      transitionDuration={{ enter: 150, exit: 0 }}
      open={!!mousePos}
      onClose={handleClose}
      onKeyDownCapture={handleKeyDown}
    >
      <List sx={{ paddingY: 0.5 }}>
        <MenuItem dense disabled>
          Arca Refresher
        </MenuItem>
      </List>
      {menuList.map(({ key, View }) => (
        <ModuleLoadBoundary
          key={key}
          moduleId={key}
          text={`[${key}] 기능의 우클릭 메뉴에 오류가 발생해 해당 기능이 중단됐습니다.`}
        >
          <List
            sx={{
              paddingY: 0.5,
              borderTop: (theme) => `1px solid ${theme.palette.divider}`,
              '&:empty': {
                display: 'none',
              },
            }}
          >
            <MenuContext.Provider
              value={{
                id: key,
                target: hitTable[key],
                closeMenu: handleClose,
              }}
            >
              <View />
            </MenuContext.Provider>
          </List>
        </ModuleLoadBoundary>
      ))}
    </Menu>
  );
}

export default ContextMenu;

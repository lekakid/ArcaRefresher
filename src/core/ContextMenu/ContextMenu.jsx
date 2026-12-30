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

function ContextMenu() {
  const dispatch = useDispatch();
  const interactionType = useSelector((state) =>
    getInteractionType(state[info.id].storage.interactionType),
  );
  const { mousePos, triggerList } = useSelector((state) => state[info.id]);

  const gestureRef = useRef({ right: false, count: 0 });
  const openRef = useRef(false);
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
      openRef.current = false;
      dispatch(setOpen(null));
    };
    const handleContext = (e) => {
      const { count: trackCount } = gestureRef.current;
      gestureRef.current.count = 0;

      // 오른쪽 클릭만으로 동작하는 상태에서 메뉴가 이미 열려있는 경우
      if (interactionType === 'r' && openRef.current) {
        openRef.current = false;
        return;
      }
      // 오른쪽 클릭 제스쳐 사용 시
      if (trackCount > 20) return;
      // 조합이 안 맞는 경우
      if (getKeyCombine(e) !== interactionType) return;

      try {
        let triggered = false;
        const entries = triggerList.map(({ key, selector }) => {
          const target = e.target.closest(selector);

          if (target) triggered = true;
          return [key, target];
        });

        if (!triggered) return;

        e.preventDefault();
        openRef.current = true;
        setHitTable(Object.fromEntries(entries));
        dispatch(setOpen([e.clientX, e.clientY]));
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
    openRef.current = false;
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

import { useEffect, useState, useSyncExternalStore } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Box } from '@mui/material';

import { getNoticeHeight, subscribeNotice } from 'components/Notice';

import SnackbarItem from './SnackbarItem';
import { closeSnack } from './slice';
import info from './info';

// 알림 카드와의 간격(px)
const NOTICE_GAP = 8;
// 알림 항목의 아래 여백(px). 바닥 위치에서 뺀다.
const ITEM_PADDING = 4;

function useWindowBlurred() {
  const [blurred, setBlurred] = useState(false);

  useEffect(() => {
    const handleBlur = () => setBlurred(true);
    const handleFocus = () => setBlurred(false);

    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    return () => {
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  return blurred;
}

export default function SnackbarAlert() {
  const dispatch = useDispatch();
  const { snacks } = useSelector((state) => state[info.id]);
  const noticeHeight = useSyncExternalStore(subscribeNotice, getNoticeHeight);
  const blurred = useWindowBlurred();
  const [hoveredKey, setHoveredKey] = useState(null);
  const [focusedKey, setFocusedKey] = useState(null);

  // 닫힌 알림은 벗어나는 이벤트가 오지 않을 수 있으므로 열린 알림만 인정한다.
  const paused =
    blurred ||
    snacks.some(
      ({ key, open }) => open && (key === hoveredKey || key === focusedKey),
    );

  // Esc는 가장 최근 알림 하나만 닫는다.
  const lastId = snacks.findLast(({ open }) => open)?.id;

  useEffect(() => {
    if (!lastId) return undefined;

    const handleKeyDown = (event) => {
      if (event.defaultPrevented || event.key !== 'Escape') return;
      dispatch(closeSnack(lastId));
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [dispatch, lastId]);

  // 알림 카드가 보이면 그 위로 올린다.
  const lift = noticeHeight ? noticeHeight + NOTICE_GAP : 0;

  return (
    <Box
      sx={(theme) => ({
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: `${8 - ITEM_PADDING + lift}px`,
        [theme.breakpoints.up('sm')]: {
          bottom: `${24 - ITEM_PADDING + lift}px`,
        },
        zIndex: theme.zIndex.snackbar,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        // 빈 곳의 페이지 클릭을 막지 않는다. 알림 자체만 클릭을 받는다.
        pointerEvents: 'none',
      })}
    >
      {snacks.map((snack) => (
        <SnackbarItem
          key={snack.key}
          snack={snack}
          paused={paused}
          onHover={setHoveredKey}
          onFocusKey={setFocusedKey}
        />
      ))}
    </Box>
  );
}

// @temporary 4.1.0 설정 버튼 이동 안내
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box,
  Button,
  ClickAwayListener,
  Paper,
  Popper,
  Typography,
} from '@mui/material';

import controlEl from './controlEl';
import info from '../info';
import { $setMovedNoticeDone, setMovedNotice } from '../slice';

const ARROW_SIZE = 12;

// 포커스 때문에 페이지가 스크롤되지 않게 한다.
const focusWithoutScroll = (el) => el?.focus({ preventScroll: true });

/**
 * 설정 버튼의 새 위치를 가리키는 말풍선
 */
export default function MovedNotice() {
  const dispatch = useDispatch();
  const open = useSelector(
    ({ [info.id]: { movedNotice, storage } }) =>
      movedNotice && !storage.movedNoticeDone,
  );
  const [arrowEl, setArrowEl] = useState(null);

  const handleClose = () => {
    dispatch(setMovedNotice(false));
    dispatch($setMovedNoticeDone(true));
  };

  return (
    <Popper
      open={open}
      anchorEl={controlEl}
      placement="top"
      popperOptions={{ strategy: 'fixed' }}
      modifiers={[
        { name: 'offset', options: { offset: [0, ARROW_SIZE] } },
        { name: 'preventOverflow', options: { padding: 8 } },
        { name: 'arrow', options: { element: arrowEl, padding: 8 } },
      ]}
      sx={{
        zIndex: 'tooltip',
        '&[data-popper-placement^="top"] .arrow': { bottom: -ARROW_SIZE / 2 },
        '&[data-popper-placement^="bottom"] .arrow': { top: -ARROW_SIZE / 2 },
      }}
    >
      <ClickAwayListener onClickAway={handleClose}>
        <Paper
          role="dialog"
          aria-label="설정 버튼 위치 안내"
          elevation={8}
          sx={{
            position: 'relative',
            maxWidth: 300,
            padding: 2,
            backgroundColor: 'primary.main',
            color: 'primary.contrastText',
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') handleClose();
          }}
        >
          <Box
            ref={setArrowEl}
            className="arrow"
            sx={{
              position: 'absolute',
              width: ARROW_SIZE,
              height: ARROW_SIZE,
              '&::before': {
                content: '""',
                display: 'block',
                width: '100%',
                height: '100%',
                backgroundColor: 'primary.main',
                transform: 'rotate(45deg)',
              },
            }}
          />
          <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
            설정 버튼이 여기로 옮겨졌습니다.
          </Typography>
          <Typography variant="body2">
            상단바의 버튼은 이제 표시되지 않습니다.
          </Typography>
          <Box sx={{ marginTop: 1.5, textAlign: 'right' }}>
            <Button
              ref={focusWithoutScroll}
              color="inherit"
              size="small"
              variant="outlined"
              onClick={handleClose}
            >
              확인
            </Button>
          </Box>
        </Paper>
      </ClickAwayListener>
    </Popper>
  );
}

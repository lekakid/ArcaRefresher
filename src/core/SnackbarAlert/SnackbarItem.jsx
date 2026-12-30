import { useCallback, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useDispatch } from 'react-redux';
import {
  Box,
  Button,
  CircularProgress,
  Collapse,
  Fade,
  IconButton,
  Paper,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloseIcon from '@mui/icons-material/Close';
import ErrorIcon from '@mui/icons-material/Error';
import InfoIcon from '@mui/icons-material/Info';

import handlers from './handlers';
import { closeSnack, removeSnack } from './slice';

const ICONS = {
  success: <CheckCircleIcon sx={{ fontSize: 22 }} />,
  error: <ErrorIcon sx={{ fontSize: 22 }} />,
  info: <InfoIcon sx={{ fontSize: 22 }} />,
  loading: <CircularProgress size={18} color="inherit" />,
};

// 멈췄다가 다시 셀 때 보장하는 최소 시간(ms)
const MIN_RESUME_TIME = 800;

const paperSx = (type) => (theme) => {
  const { palette } = theme;
  const color = palette[type === 'loading' ? 'primary' : type].main;
  const paper = palette.background.paper;
  const tint = palette.mode === 'dark' ? 18 : 10;

  return {
    display: 'flex',
    alignItems: 'flex-start',
    flexShrink: 0,
    gap: '12px',
    boxSizing: 'border-box',
    width: '340px',
    maxWidth: '100%',
    padding: '10px 8px 10px 12px',
    borderRadius: '4px',
    pointerEvents: 'auto',
    backgroundColor: `color-mix(in srgb, ${color} ${tint}%, ${paper})`,
    // 다크 모드에서 Paper가 덧씌우는 배경 이미지를 없앤다.
    backgroundImage: 'none',
    border: `1px solid color-mix(in srgb, ${color} 40%, ${paper})`,
    borderLeft: `4px solid ${color}`,
    '& .snack-icon': { color },
  };
};

// 자동으로 닫는 타이머. rev가 바뀌면 처음부터 다시 센다.
function useAutoClose({ open, time, rev, paused, onClose }) {
  const budgetRef = useRef({ rev, left: time });

  useEffect(() => {
    if (budgetRef.current.rev !== rev) {
      budgetRef.current = { rev, left: time };
    }
    if (!open || paused || time === null) return undefined;

    const budget = budgetRef.current;
    const startedAt = Date.now();
    const timer = setTimeout(onClose, budget.left);

    return () => {
      clearTimeout(timer);
      budget.left = Math.max(
        budget.left - (Date.now() - startedAt),
        MIN_RESUME_TIME,
      );
    };
  }, [open, time, rev, paused, onClose]);
}

// 같은 알림이 반복되면 살짝 커졌다 돌아온다.
function usePulse(element, { rev, type, msg }) {
  const previousRef = useRef({ rev, type, msg });

  useEffect(() => {
    const previous = previousRef.current;
    previousRef.current = { rev, type, msg };

    if (!element || previous.rev === rev) return;
    if (previous.type !== type || previous.msg !== msg) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    element.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.04)' },
        { transform: 'scale(1)' },
      ],
      { duration: 200, easing: 'ease-out' },
    );
  }, [element, rev, type, msg]);
}

export default function SnackbarItem({ snack, paused, onHover, onFocusKey }) {
  const dispatch = useDispatch();
  const { key, id, type, msg, time, rev, open, actionLabel } = snack;
  const [element, setElement] = useState(null);
  const [mountedOpen] = useState(open);

  const handleClose = useCallback(() => {
    dispatch(closeSnack(id));
  }, [dispatch, id]);

  const handleExited = useCallback(() => {
    handlers.delete(id);
    dispatch(removeSnack(key));
  }, [dispatch, id, key]);

  const handleDismiss = () => {
    handlers.get(id)?.onClose?.();
    handleClose();
  };

  const handleAction = () => {
    const action = handlers.get(id)?.action;
    handleClose();
    action?.onClick();
  };

  // 화면에 나오기 전에 닫힌 알림은 퇴장 애니메이션이 없으므로 바로 제거한다.
  useEffect(() => {
    if (!mountedOpen) handleExited();
  }, [mountedOpen, handleExited]);

  useAutoClose({ open, time, rev, paused, onClose: handleClose });
  usePulse(element, { rev, type, msg });

  // 터치는 벗어나는 이벤트가 바로 오지 않으므로 마우스만 인정한다.
  const handlePointerEnter = (event) => {
    if (event.pointerType === 'mouse') onHover(key);
  };

  const handlePointerLeave = () => {
    onHover(null);
  };

  // 마우스 클릭으로 생긴 포커스는 제외한다.
  const handleFocus = (event) => {
    if (event.target.matches(':focus-visible')) onFocusKey(key);
  };

  const handleBlur = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) onFocusKey(null);
  };

  return (
    <Collapse in={open} appear onExited={handleExited} sx={{ width: '100%' }}>
      <Fade in={open} appear>
        {/* 상하 여백은 알림 사이 간격(8px), 좌우 여백은 좁은 화면의 가장자리 간격이다. */}
        <Box sx={{ display: 'flex', justifyContent: 'center', p: '4px 8px' }}>
          <Paper
            ref={setElement}
            elevation={6}
            role={type === 'error' ? 'alert' : 'status'}
            sx={paperSx(type)}
            onPointerEnter={handlePointerEnter}
            onPointerLeave={handlePointerLeave}
            onFocus={handleFocus}
            onBlur={handleBlur}
          >
            <Box
              className="snack-icon"
              sx={{
                display: 'flex',
                flexShrink: 0,
                alignItems: 'center',
                justifyContent: 'center',
                width: '22px',
                height: '22px',
              }}
            >
              {ICONS[type]}
            </Box>
            <Box
              sx={{
                flex: 1,
                minWidth: 0,
                typography: 'body2',
                fontSize: '14px',
                lineHeight: '22px',
                whiteSpace: 'pre-line',
                wordBreak: 'keep-all',
                overflowWrap: 'anywhere',
              }}
            >
              {msg}
              {actionLabel && (
                <Box>
                  <Button
                    size="small"
                    color={type === 'loading' ? 'primary' : type}
                    sx={{ minWidth: 0, ml: '-5px', mt: '4px' }}
                    onClick={handleAction}
                  >
                    {actionLabel}
                  </Button>
                </Box>
              )}
            </Box>
            <IconButton
              size="small"
              aria-label="닫기"
              // 버튼(30px)의 중심을 문구 첫 줄(22px)의 중심에 맞춘다.
              sx={{ flexShrink: 0, my: '-4px', p: '5px' }}
              onClick={handleDismiss}
            >
              <CloseIcon sx={{ fontSize: 20 }} />
            </IconButton>
          </Paper>
        </Box>
      </Fade>
    </Collapse>
  );
}

SnackbarItem.propTypes = {
  snack: PropTypes.shape({
    key: PropTypes.string.isRequired,
    id: PropTypes.string.isRequired,
    type: PropTypes.oneOf(['success', 'error', 'info', 'loading']).isRequired,
    msg: PropTypes.string.isRequired,
    time: PropTypes.number,
    rev: PropTypes.number.isRequired,
    open: PropTypes.bool.isRequired,
    actionLabel: PropTypes.string,
  }).isRequired,
  paused: PropTypes.bool.isRequired,
  onHover: PropTypes.func.isRequired,
  onFocusKey: PropTypes.func.isRequired,
};

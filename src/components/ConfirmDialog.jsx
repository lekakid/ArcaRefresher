import { useCallback, useEffect } from 'react';
import PropTypes from 'prop-types';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
} from '@mui/material';

import { blockNotices } from './Notice';

const defaultButtonList = [
  { label: '예', value: true, key: 'Enter' },
  { label: '아니오', value: false, key: 'Escape', variant: 'contained' },
];

function ConfirmDialog({
  open,
  onDone,
  title,
  content,
  buttonList = defaultButtonList,
  maxWidth,
}) {
  const handleBtnDown = useCallback(
    (value) => {
      onDone(typeof value === 'function' ? value() : value);
    },
    [onDone],
  );

  // 알림 카드가 확인 창을 가리지 않게 한다
  useEffect(() => {
    if (!open) return undefined;
    return blockNotices();
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;

    const keyDownEvent = (e) => {
      if (e.repeat) return;
      const value = buttonList.find((btn) => btn.key === e.key)?.value;
      if (value === undefined) return;

      e.preventDefault();
      e.stopPropagation();
      handleBtnDown(value);
    };

    window.addEventListener('keydown', keyDownEvent, true);
    return () => window.removeEventListener('keydown', keyDownEvent, true);
  }, [open, buttonList, handleBtnDown]);

  const dialogContent =
    typeof content === 'string' ? (
      <DialogContentText>{content}</DialogContentText>
    ) : (
      content
    );

  return (
    <Dialog open={open} fullWidth={!!maxWidth} maxWidth={maxWidth}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>{dialogContent}</DialogContent>
      <DialogActions>
        {buttonList.map(({ variant, color, label, value }) => (
          <Button
            key={label}
            variant={variant}
            color={color}
            onClick={() => handleBtnDown(value)}
          >
            {label}
          </Button>
        ))}
      </DialogActions>
    </Dialog>
  );
}

ConfirmDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  onDone: PropTypes.func.isRequired,
  title: PropTypes.string.isRequired,
  content: PropTypes.oneOfType([PropTypes.string, PropTypes.node]).isRequired,
  buttonList: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.string.isRequired,
      value: PropTypes.any.isRequired,
      key: PropTypes.string,
      variant: PropTypes.string,
      color: PropTypes.string,
    }),
  ),
  maxWidth: PropTypes.oneOf(['xs', 'sm', 'md', 'lg', 'xl']),
};

export default ConfirmDialog;

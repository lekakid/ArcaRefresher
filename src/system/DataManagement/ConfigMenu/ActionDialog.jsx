import { useEffect } from 'react';
import PropTypes from 'prop-types';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
} from '@mui/material';

import { blockNotices } from 'component/Notice';

function ActionDialogBody({ title, content, confirmLabel, color, onSelect }) {
  // 알림 카드가 창을 가리지 않게 한다
  useEffect(() => blockNotices(), []);

  return (
    <>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent sx={{ color: 'text.secondary' }}>{content}</DialogContent>
      <DialogActions>
        <Button onClick={() => onSelect(false)}>취소</Button>
        <Button
          variant="contained"
          color={color}
          onClick={() => onSelect(true)}
        >
          {confirmLabel}
        </Button>
      </DialogActions>
    </>
  );
}

ActionDialogBody.propTypes = {
  title: PropTypes.string.isRequired,
  content: PropTypes.node.isRequired,
  confirmLabel: PropTypes.string.isRequired,
  color: PropTypes.oneOf(['primary', 'error']),
  onSelect: PropTypes.func.isRequired,
};

// request는 useAsk가 만든다. null이면 닫는다.
function ActionDialog({ request }) {
  return (
    <Dialog
      open={!!request}
      fullWidth
      maxWidth="xs"
      onClose={() => request?.done(false)}
    >
      {request && (
        <ActionDialogBody {...request.props} onSelect={request.done} />
      )}
    </Dialog>
  );
}

ActionDialog.propTypes = {
  request: PropTypes.shape({
    props: PropTypes.object.isRequired,
    done: PropTypes.func.isRequired,
  }),
};

export default ActionDialog;

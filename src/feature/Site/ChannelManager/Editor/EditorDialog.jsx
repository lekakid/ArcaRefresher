import { useId, useState } from 'react';
import PropTypes from 'prop-types';
import { Dialog, DialogTitle, IconButton, useMediaQuery } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

import EditorContent from './EditorContent';

/** 구독 그룹 편집 창 */
function EditorDialog({ subs, open, onClose }) {
  const mobile = useMediaQuery((theme) => theme.breakpoints.down('md'));
  const titleId = useId();
  // 모바일 그룹 메뉴를 창 안에 띄우기 위한 요소
  const [paper, setPaper] = useState(null);

  return (
    <Dialog
      fullScreen={mobile}
      fullWidth
      maxWidth="md"
      aria-labelledby={titleId}
      // 사이트 단축키로 새지 않게 함
      onKeyDown={(e) => e.stopPropagation()}
      slotProps={{ paper: { ref: setPaper, sx: { overflow: 'hidden' } } }}
      open={open}
      onClose={onClose}
    >
      <DialogTitle
        component="div"
        sx={{ display: 'flex', alignItems: 'center', px: 2, py: 1.5 }}
      >
        <span id={titleId} style={{ flex: 1 }}>
          구독 그룹 편집
        </span>
        <IconButton aria-label="닫기" title="닫기" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <EditorContent subs={subs} mobile={mobile} container={paper} />
    </Dialog>
  );
}

EditorDialog.propTypes = {
  subs: PropTypes.array.isRequired,
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default EditorDialog;

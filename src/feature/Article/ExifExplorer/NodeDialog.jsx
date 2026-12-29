import { useId } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  useMediaQuery,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

import CopyButton from './CopyButton';
import NodeViewer from './NodeViewer';

/** ComfyUI prompt의 노드를 살펴보는 창. EXIF 정보 창 위에 뜬다. */
function NodeDialog({ open, title, text, nodes, onClose }) {
  const titleId = useId();
  const mobile = useMediaQuery((theme) => theme.breakpoints.down('md'));

  return (
    <Dialog
      fullWidth
      fullScreen={mobile}
      maxWidth="md"
      open={open}
      onClose={onClose}
      aria-labelledby={titleId}
      // 우클릭 메뉴의 글자 이동과 단축키로 전달하지 않음
      onKeyDown={(e) => e.stopPropagation()}
      slotProps={{
        // 검색 결과 수에 따라 창 크기가 바뀌지 않게 한다.
        paper: { sx: { height: { md: '80vh' } } },
      }}
    >
      <DialogTitle
        // 지정하지 않으면 titleId가 여기에도 붙어 버튼까지 창 이름이 된다.
        id={`${titleId}-bar`}
        sx={{ display: 'flex', alignItems: 'center', gap: 1, pr: 1.5 }}
      >
        <Box
          component="span"
          id={titleId}
          sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}
        >
          {title}
        </Box>
        <CopyButton title={title} text={text} />
        <IconButton aria-label="닫기" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent
        dividers
        sx={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
      >
        <NodeViewer nodes={nodes} />
      </DialogContent>
    </Dialog>
  );
}

NodeDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  title: PropTypes.string.isRequired,
  text: PropTypes.string.isRequired,
  nodes: PropTypes.array.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default NodeDialog;

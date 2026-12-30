import { useState } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  Collapse,
  Divider,
  Fade,
  IconButton,
  Paper,
  Typography,
} from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DeleteIcon from '@mui/icons-material/Delete';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import DriveFileMoveIcon from '@mui/icons-material/DriveFileMove';
import RemoveDoneIcon from '@mui/icons-material/RemoveDone';

const NARROW = '@media (max-width: 359.95px)';
const reducedMotion = {
  '@media (prefers-reduced-motion: reduce)': { transition: 'none !important' },
};

function ActionButton({ label, icon, ...props }) {
  return (
    <IconButton
      aria-label={label}
      sx={{
        flexDirection: 'column',
        gap: '2px',
        minWidth: 48,
        p: 0.5,
        borderRadius: '16px',
        [NARROW]: { minWidth: 44 },
      }}
      {...props}
    >
      {icon}
      <Box
        component="span"
        sx={{ fontSize: 11, lineHeight: '14px', whiteSpace: 'nowrap' }}
      >
        {label}
      </Box>
    </IconButton>
  );
}

ActionButton.propTypes = {
  label: PropTypes.string.isRequired,
  icon: PropTypes.node.isRequired,
};

const floatSx = {
  flexShrink: 0,
  display: 'flex',
  alignItems: 'center',
  height: 56,
  borderRadius: '28px',
  border: 1,
  borderColor: 'divider',
  whiteSpace: 'nowrap',
};

/**
 * 이미지 목록 위에 떠 있는 선택 개수와 동작 버튼
 */
function SelectionBar({
  mobile,
  count,
  onMove,
  onCopy,
  onRemove,
  onSelectAll,
  onClear,
}) {
  const selecting = count > 0;
  // 사라지는 동안 0개로 보이지 않게 마지막 개수를 유지
  const [shownCount, setShownCount] = useState(count);
  if (selecting && count !== shownCount) setShownCount(count);

  const side = mobile ? 16 : 24;

  return (
    <Box
      data-gallery-bar
      sx={{
        position: 'absolute',
        left: side,
        right: side,
        bottom: 'calc(24px + env(safe-area-inset-bottom))',
        zIndex: 2,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: 1,
        pointerEvents: 'none',
        [NARROW]: { left: 8, right: 8 },
      }}
    >
      <Fade in={selecting} timeout={200}>
        <Paper
          elevation={6}
          aria-live="polite"
          sx={{
            ...floatSx,
            px: mobile ? '14px' : '20px',
            [NARROW]: { px: 1, '& p': { fontSize: 12 } },
            ...reducedMotion,
          }}
        >
          <Typography variant="body2">
            {shownCount > 0 && `${shownCount}개 선택`}
          </Typography>
        </Paper>
      </Fade>
      <Paper
        elevation={6}
        sx={{
          ...floatSx,
          px: mobile ? 1 : 1.5,
          pointerEvents: 'auto',
          [NARROW]: { px: 0.5 },
        }}
      >
        <Collapse
          orientation="horizontal"
          in={selecting}
          timeout={200}
          sx={reducedMotion}
        >
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <ActionButton
              label="이동"
              icon={<DriveFileMoveIcon />}
              onClick={onMove}
            />
            <ActionButton
              label="복사"
              icon={<ContentCopyIcon />}
              onClick={onCopy}
            />
            <ActionButton
              label="삭제"
              icon={<DeleteIcon />}
              color="error"
              onClick={onRemove}
            />
            <Divider
              orientation="vertical"
              flexItem
              sx={{ m: 0.5, [NARROW]: { mx: '2px' } }}
            />
          </Box>
        </Collapse>
        <ActionButton
          label={selecting ? '전체 해제' : '전체 선택'}
          icon={selecting ? <RemoveDoneIcon /> : <DoneAllIcon />}
          onClick={selecting ? onClear : onSelectAll}
        />
      </Paper>
    </Box>
  );
}

SelectionBar.propTypes = {
  mobile: PropTypes.bool.isRequired,
  count: PropTypes.number.isRequired,
  onMove: PropTypes.func.isRequired,
  onCopy: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
  onSelectAll: PropTypes.func.isRequired,
  onClear: PropTypes.func.isRequired,
};

export default SelectionBar;

import PropTypes from 'prop-types';
import { Box, Fade, IconButton, Paper, Typography } from '@mui/material';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import RemoveDoneIcon from '@mui/icons-material/RemoveDone';

const NARROW = '@media (max-width: 359.95px)';

export function ActionButton({ label, icon, ...props }) {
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

// clear가 참이면 해제 버튼이 됩니다.
export function SelectAllButton({ clear, clearLabel, onSelectAll, onClear }) {
  return (
    <ActionButton
      label={clear ? clearLabel : '전체 선택'}
      icon={clear ? <RemoveDoneIcon /> : <DoneAllIcon />}
      onClick={clear ? onClear : onSelectAll}
    />
  );
}

SelectAllButton.propTypes = {
  clear: PropTypes.bool.isRequired,
  clearLabel: PropTypes.string.isRequired,
  onSelectAll: PropTypes.func.isRequired,
  onClear: PropTypes.func.isRequired,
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
 * 이미지 목록 위에 떠 있는 막대. 왼쪽은 선택 개수, 오른쪽은 children의 동작 버튼입니다.
 */
function SelectionBar({ mobile, label, showLabel, children }) {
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
      <Fade in={showLabel} timeout={200}>
        <Paper
          elevation={6}
          aria-live="polite"
          sx={{
            ...floatSx,
            px: mobile ? '14px' : '20px',
            [NARROW]: { px: 1, '& p': { fontSize: 12 } },
            '@media (prefers-reduced-motion: reduce)': {
              transition: 'none !important',
            },
          }}
        >
          <Typography variant="body2">{label}</Typography>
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
        {children}
      </Paper>
    </Box>
  );
}

SelectionBar.propTypes = {
  mobile: PropTypes.bool.isRequired,
  label: PropTypes.node,
  showLabel: PropTypes.bool.isRequired,
  children: PropTypes.node.isRequired,
};

export default SelectionBar;

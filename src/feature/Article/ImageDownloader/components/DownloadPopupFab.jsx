import { forwardRef } from 'react';
import { useSelector } from 'react-redux';
import PropTypes from 'prop-types';
import { Box, CircularProgress, IconButton } from '@mui/material';
import PriorityHighIcon from '@mui/icons-material/PriorityHigh';

import info from '../info';
import { selectPercent } from './popupSelector';

const reducedMotionSx = {
  '@media (prefers-reduced-motion: reduce)': {
    '& .MuiCircularProgress-circle': { transition: 'none' },
  },
};

// 접었을 때의 원형 버튼
const DownloadPopupFab = forwardRef(function DownloadPopupFab(
  { label, badge, current, ended, error, onClick },
  ref,
) {
  const percent = useSelector(selectPercent);
  // 모두 받으면 첫 이미지를 남긴다.
  const index = ended ? 0 : current;
  const thumb = useSelector(
    (state) => state[info.id].download?.items[index]?.thumb,
  );
  const color = error ? 'error' : 'primary';

  return (
    <IconButton
      ref={ref}
      aria-label={label}
      aria-expanded={false}
      onClick={onClick}
      sx={{
        position: 'fixed',
        right: 16,
        bottom: 72,
        zIndex: (theme) => theme.zIndex.speedDial,
        width: 64,
        height: 64,
        p: 0,
        bgcolor: 'background.paper',
        boxShadow: 8,
        '&:hover': { bgcolor: 'background.paper' },
        '&.Mui-focusVisible': {
          outline: '2px solid',
          outlineColor: 'primary.main',
          outlineOffset: '2px',
        },
      }}
    >
      <CircularProgress
        aria-hidden
        variant="determinate"
        value={percent}
        size={64}
        thickness={2.75}
        color={color}
        enableTrackSlot
        sx={{ position: 'absolute', inset: 0, ...reducedMotionSx }}
      />
      <Box
        sx={{
          position: 'absolute',
          inset: 8,
          borderRadius: '50%',
          overflow: 'hidden',
          display: 'grid',
          placeItems: 'center',
          ...(error && {
            bgcolor: 'error.main',
            color: 'error.contrastText',
          }),
        }}
      >
        {error ? (
          <PriorityHighIcon />
        ) : (
          <Box
            component="img"
            src={thumb}
            alt=""
            sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        )}
      </Box>
      <Box
        component="span"
        sx={{
          position: 'absolute',
          left: '50%',
          bottom: -8,
          transform: 'translateX(-50%)',
          px: '7px',
          borderRadius: '9px',
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
          fontSize: 11,
          lineHeight: '18px',
          whiteSpace: 'nowrap',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {badge}
      </Box>
    </IconButton>
  );
});

DownloadPopupFab.propTypes = {
  label: PropTypes.string.isRequired,
  badge: PropTypes.string.isRequired,
  current: PropTypes.number.isRequired,
  ended: PropTypes.bool.isRequired,
  error: PropTypes.bool.isRequired,
  onClick: PropTypes.func.isRequired,
};

export default DownloadPopupFab;

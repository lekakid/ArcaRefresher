import PropTypes from 'prop-types';
import { Button, IconButton } from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';

import { useSnackbarAlert } from 'core/SnackbarAlert';

function useCopy(text) {
  const setSnack = useSnackbarAlert();

  return async () => {
    try {
      await navigator.clipboard.writeText(text);
      setSnack({ type: 'success', msg: '클립보드에 복사했습니다.' });
    } catch (error) {
      console.warn('[ExifExplorer] 복사 실패', error);
      setSnack({ type: 'error', msg: '복사하지 못했습니다.' });
    }
  };
}

function CopyButton({ title, text }) {
  const handleClick = useCopy(text);

  return (
    <Button
      size="small"
      variant="outlined"
      startIcon={<ContentCopyIcon />}
      aria-label={`${title} 복사`}
      onClick={handleClick}
      sx={{ flexShrink: 0 }}
    >
      복사
    </Button>
  );
}

CopyButton.propTypes = {
  title: PropTypes.string.isRequired,
  text: PropTypes.string.isRequired,
};

export function CopyValueButton({ name, text }) {
  const handleClick = useCopy(text);

  return (
    <IconButton
      size="small"
      aria-label={`${name} 값 복사`}
      onClick={handleClick}
      sx={{ flexShrink: 0, p: 0.25 }}
    >
      <ContentCopyIcon sx={{ fontSize: 16 }} />
    </IconButton>
  );
}

CopyValueButton.propTypes = {
  name: PropTypes.string.isRequired,
  text: PropTypes.string.isRequired,
};

export default CopyButton;

import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Stack,
  Typography,
} from '@mui/material';
import LaunchIcon from '@mui/icons-material/Launch';

import { blockNotices } from 'components/Notice';
import { FOREGROUND, open as openUrl } from 'func/window';

function LoginCode({ userCode, url, expiresAt }) {
  const [now, setNow] = useState(() => Date.now());
  const [copyFailed, setCopyFailed] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const remain = Math.max(0, Math.ceil((expiresAt - now) / 1000));
  // 복사에 실패해도 페이지는 연다
  const handleOpen = async () => {
    try {
      await navigator.clipboard.writeText(userCode);
      setCopyFailed(false);
    } catch (error) {
      console.warn('[SettingSync] 복사 실패', error);
      setCopyFailed(true);
    }
    openUrl(url, FOREGROUND);
  };

  return (
    <Stack sx={{ gap: 2, alignItems: 'center', textAlign: 'center' }}>
      <DialogContentText>
        로그인 페이지에 아래 코드를 입력해 주세요.
      </DialogContentText>
      <Typography
        variant="h4"
        component="div"
        sx={{
          fontFamily: 'monospace',
          letterSpacing: 2,
          maxWidth: '100%',
          wordBreak: 'break-all',
          userSelect: 'all',
        }}
      >
        {userCode}
      </Typography>
      <Button
        variant="contained"
        startIcon={<LaunchIcon />}
        onClick={handleOpen}
      >
        코드 복사하고 로그인 페이지 열기
      </Button>
      {copyFailed && (
        <Alert severity="warning">
          코드를 복사하지 못했습니다. 코드를 직접 입력해 주세요.
        </Alert>
      )}
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        남은 시간 {Math.floor(remain / 60)}:
        {String(remain % 60).padStart(2, '0')}
      </Typography>
      <Typography variant="caption" sx={{ color: 'warning.main' }}>
        여럿이 함께 쓰는 PC에서는 연결하지 마세요.
      </Typography>
    </Stack>
  );
}

LoginCode.propTypes = {
  userCode: PropTypes.string.isRequired,
  url: PropTypes.string.isRequired,
  expiresAt: PropTypes.number.isRequired,
};

function LoginDialogBody({ login, onRetry, onCancel }) {
  // 알림 카드가 창을 가리지 않게 한다
  useEffect(() => blockNotices(), []);

  return (
    <>
      <DialogTitle>Google Drive 연결</DialogTitle>
      <DialogContent>
        {login.status === 'loading' && (
          <Stack sx={{ alignItems: 'center' }}>
            <CircularProgress aria-label="로그인 코드 받는 중" />
          </Stack>
        )}
        {login.status === 'code' && (
          <LoginCode
            key={login.userCode}
            userCode={login.userCode}
            url={login.url}
            expiresAt={login.expiresAt}
          />
        )}
        {login.status === 'expired' && (
          <DialogContentText>로그인 코드가 만료되었습니다.</DialogContentText>
        )}
      </DialogContent>
      <DialogActions>
        {login.status === 'expired' && (
          <Button onClick={onRetry}>코드 다시 받기</Button>
        )}
        <Button onClick={onCancel}>취소</Button>
      </DialogActions>
    </>
  );
}

const loginShape = PropTypes.shape({
  status: PropTypes.oneOf(['loading', 'code', 'expired']).isRequired,
  userCode: PropTypes.string,
  url: PropTypes.string,
  expiresAt: PropTypes.number,
});

LoginDialogBody.propTypes = {
  login: loginShape.isRequired,
  onRetry: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
};

// login이 null이면 닫는다. 바깥을 눌러서는 닫히지 않는다.
function LoginDialog({ login, onRetry, onCancel }) {
  return (
    <Dialog open={!!login} fullWidth maxWidth="xs">
      {login && (
        <LoginDialogBody login={login} onRetry={onRetry} onCancel={onCancel} />
      )}
    </Dialog>
  );
}

LoginDialog.propTypes = {
  login: loginShape,
  onRetry: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
};

export default LoginDialog;

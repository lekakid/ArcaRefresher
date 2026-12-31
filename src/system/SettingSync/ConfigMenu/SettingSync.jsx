import { memo, useCallback, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useSelector, useStore } from 'react-redux';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Collapse,
  DialogContentText,
  Divider,
  ListItemButton,
  ListItemText,
  Stack,
  Switch,
  Typography,
} from '@mui/material';
import DeleteForeverIcon from '@mui/icons-material/DeleteForever';
import LinkIcon from '@mui/icons-material/Link';
import LinkOffIcon from '@mui/icons-material/LinkOff';
import ListIcon from '@mui/icons-material/List';
import SyncIcon from '@mui/icons-material/Sync';

import { ConfigSection, CustomRow } from 'core/ConfigMenu/components';
import configMenuInfo from 'core/ConfigMenu/info';
import { useSnackbarAlert } from 'core/SnackbarAlert';
import { subscribeModified } from 'store/storage';
import { getModules } from 'store/sync';
import { ConfirmDialog, useAsk } from 'components';

import { startLogin } from '../auth';
import { clearAuto, readAuto, subscribeAuto, writeAuto } from '../autoState';
import SyncError from '../errors';
import {
  deleteRemote,
  disconnect,
  isPending,
  readExcludedIds,
  readSyncInfo,
  runSync,
  writeExcludedIds,
} from '../sync';
import DataDialog from './DataDialog';
import LoginDialog from './LoginDialog';
import MergeDialog from './MergeDialog';
import { STOPPED_MESSAGES, getErrorMessage, getModuleName } from './messages';

const LOGIN_URL_PREFIX = 'https://www.google.com/';
const KEYWORDS = [
  '동기화할 데이터',
  'Google Drive 연결 해제',
  '지금 동기화',
  '자동 동기화',
  'Drive 데이터 삭제',
];

const formatTime = (time) => new Date(time).toLocaleString('ko-KR');

const buttonSx = { flex: { xs: '1 1 100%', sm: '0 0 auto' } };

const deleteContent = (
  <>
    Drive에 저장한 동기화 데이터를 모두 지웁니다. 되돌릴 수 없습니다.
    <ul>
      <li>이 브라우저의 설정과 연결은 남습니다.</li>
      <li>
        다른 브라우저에서 동기화하면 그 브라우저의 설정이 다시 올라갑니다.
      </li>
      <li>빈 &apos;Arca Refresher&apos; 폴더는 남습니다.</li>
    </ul>
  </>
);

function Row({ label, description, icon, disabled, onClick }) {
  return (
    <ListItemButton disabled={disabled} onClick={onClick} sx={{ gap: 1.5 }}>
      <ListItemText primary={label} secondary={description} />
      {icon}
    </ListItemButton>
  );
}

Row.propTypes = {
  label: PropTypes.string.isRequired,
  description: PropTypes.string,
  icon: PropTypes.node.isRequired,
  disabled: PropTypes.bool,
  onClick: PropTypes.func.isRequired,
};

function readStatus() {
  const auto = readAuto();
  return { auto, pending: auto !== null && isPending(auto) };
}

// 자동 동기화가 켜져 있을 때 마지막 동기화 아래에 붙이는 안내
function getAutoHint({ auto, pending }) {
  if (!auto || auto.stopped) return null;
  if (auto.failure) {
    return auto.failure.code === 'network'
      ? 'Google에 연결하지 못했습니다. 다음에 페이지를 열 때 다시 시도합니다.'
      : 'Drive의 설정을 확인하지 못했습니다. 다음에 페이지를 열 때 다시 시도합니다.';
  }
  return pending ? '바뀐 설정은 설정 창을 닫으면 동기화됩니다.' : null;
}

function getAutoWarning(auto, excluded) {
  if (!auto) return null;
  if (auto.stopped) {
    return auto.stopped === 'loggedOut' ? null : STOPPED_MESSAGES[auto.stopped];
  }

  const held = auto.held?.filter(({ id }) => !excluded.includes(id)) ?? [];
  if (held.length === 0) return null;
  return (
    <>
      현재 설정과 Drive의 설정이 서로 달라 동기화되지 않은 기능이 있습니다.
      <br />
      &apos;지금 동기화&apos;를 눌러 사용할 설정을 골라 주세요.
      <Box component="ul" sx={{ mt: 0.75, mb: 0, pl: 2.5 }}>
        {held.map(({ id }) => (
          <li key={id}>{getModuleName(id)}</li>
        ))}
      </Box>
    </>
  );
}

function SettingSync({ busy, notice, setNotice, runTask }) {
  const store = useStore();
  const open = useSelector((state) => state[configMenuInfo.id].open);
  const setSnack = useSnackbarAlert();

  const [syncInfo, setSyncInfo] = useState(readSyncInfo);
  const [excluded, setExcluded] = useState(readExcludedIds);
  const [status, setStatus] = useState(readStatus);
  const [dataOpen, setDataOpen] = useState(false);
  const [login, setLogin] = useState(null);
  const [confirm, confirmDialog] = useAsk(ConfirmDialog);
  const [chooseItems, mergeDialog] = useAsk(MergeDialog);

  const mounted = useRef(true);
  const loginRef = useRef(null);

  // 설정 창을 다시 열면 다른 탭에서 바뀐 상태를 읽는다
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) {
      setSyncInfo(readSyncInfo());
      setExcluded(readExcludedIds());
      setStatus(readStatus());
    } else {
      setDataOpen(false);
    }
  }

  const abortLogin = useCallback(() => {
    loginRef.current?.abort();
  }, []);

  // 설정 창은 닫아도 마운트된 채라 열림 상태를 따로 확인한다
  useEffect(() => {
    if (!open) abortLogin();
  }, [open, abortLogin]);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      abortLogin();
    };
  }, [abortLogin]);

  // 화면이 열려 있는 동안 바뀐 설정과 자동 동기화 상태를 따라간다
  useEffect(() => {
    const update = () => {
      setStatus(readStatus());
      setSyncInfo(readSyncInfo());
    };
    update();
    const unsubscribeAuto = subscribeAuto(update);
    const unsubscribeModified = subscribeModified(update);
    return () => {
      unsubscribeAuto();
      unsubscribeModified();
    };
  }, []);

  const showError = useCallback(
    (message) => setNotice({ area: 'drive', severity: 'error', message }),
    [setNotice],
  );

  const handleConnect = useCallback(async () => {
    loginRef.current?.abort();
    const controller = new AbortController();
    loginRef.current = controller;
    const isCurrent = () => mounted.current && loginRef.current === controller;
    setNotice(null);
    setLogin({ status: 'loading' });

    try {
      const { userCode, verificationUrl, expiresAt, done } = await startLogin({
        signal: controller.signal,
      });
      if (!isCurrent()) return;
      if (!String(verificationUrl).startsWith(LOGIN_URL_PREFIX)) {
        controller.abort();
        setLogin(null);
        showError(
          'Google 로그인 주소가 올바르지 않아 연결을 중단했습니다. 잠시 뒤에 다시 시도해 주세요.',
        );
        return;
      }

      setLogin({
        status: 'code',
        userCode,
        url: verificationUrl,
        expiresAt,
      });
      await done;
      if (readAuto()?.stopped === 'loggedOut') {
        writeAuto({ stopped: undefined, failure: undefined });
      }
      if (!isCurrent()) return;

      setLogin(null);
      setSnack({ type: 'success', msg: 'Google Drive에 연결했습니다.' });
      setSyncInfo(readSyncInfo());
    } catch (error) {
      if (!isCurrent()) return;

      if (error.code === 'expired') {
        setLogin({ status: 'expired' });
        return;
      }
      setLogin(null);
      if (error.code === 'aborted') return;
      if (!(error instanceof SyncError)) console.error('[SettingSync]', error);
      showError(getErrorMessage(error));
    }
  }, [setNotice, setSnack, showError]);

  const handleCancelLogin = useCallback(() => {
    loginRef.current?.abort();
    loginRef.current = null;
    setLogin(null);
  }, []);

  const handleOpenData = useCallback(() => {
    setExcluded(readExcludedIds());
    setDataOpen(true);
  }, []);

  const handleToggle = useCallback((ids, enabled) => {
    // 다른 탭에서 바꾼 목록을 덮어쓰지 않도록 다시 읽는다
    const next = new Set(readExcludedIds());
    ids.forEach((id) => (enabled ? next.delete(id) : next.add(id)));
    writeExcludedIds([...next]);
    setExcluded(readExcludedIds());
  }, []);

  const handleSync = useCallback(
    (enableAuto) => {
      runTask('sync', 'drive', async (signal) => {
        try {
          const { changed, uploaded, skipped } = await runSync({
            store,
            chooseItems: (items) =>
              chooseItems({ items, source: 'drive' }, signal),
            signal,
            enableAuto,
          });
          let message = '바뀐 설정이 없어 최신 상태입니다.';
          if (enableAuto) message = '자동 동기화를 켰습니다.';
          else if (changed || uploaded) message = '동기화했습니다.';

          if (skipped.length === 0) {
            setSnack({ type: 'success', msg: message });
            return;
          }
          setNotice({
            area: 'drive',
            severity: 'warning',
            message: `${message} 스크립트 버전이 달라 건너뛴 기능: ${skipped.map(getModuleName).join(', ')}`,
          });
        } finally {
          if (mounted.current) setSyncInfo(readSyncInfo());
        }
      });
    },
    [runTask, store, chooseItems, setNotice, setSnack],
  );

  const handleDisconnect = useCallback(() => {
    runTask('disconnect', 'drive', () => {
      disconnect();
      setSyncInfo(readSyncInfo());
      setSnack({ type: 'success', msg: '연결을 해제했습니다.' });
    });
  }, [runTask, setSnack]);

  const handleDeleteRemote = useCallback(() => {
    runTask('delete', 'drive', async (signal) => {
      const accepted = await confirm(
        {
          title: 'Drive 데이터 삭제',
          content: (
            <DialogContentText component="div">
              {deleteContent}
            </DialogContentText>
          ),
          maxWidth: 'xs',
          buttonList: [
            { label: '취소', value: false, key: 'Escape' },
            {
              label: '삭제',
              value: true,
              variant: 'contained',
              color: 'error',
            },
          ],
        },
        signal,
      );
      if (!accepted) return;

      try {
        await deleteRemote({ signal });
        setSnack({
          type: 'success',
          msg: 'Drive의 동기화 데이터를 삭제했습니다.',
        });
      } finally {
        if (mounted.current) setSyncInfo(readSyncInfo());
      }
    });
  }, [runTask, confirm, setSnack]);

  const { configured, linked, syncedAt } = syncInfo;
  const allExcluded = getModules()
    .filter(({ sync }) => sync)
    .every(({ id }) => excluded.includes(id));
  const { auto } = status;
  const ownAlert = notice?.area === 'drive' && (
    <Alert severity={notice.severity}>{notice.message}</Alert>
  );
  const warning = getAutoWarning(auto, excluded);
  const alert =
    ownAlert || (warning && <Alert severity="warning">{warning}</Alert>);
  const lostAlert =
    ownAlert ||
    (auto && <Alert severity="error">{STOPPED_MESSAGES.loggedOut}</Alert>);
  const hint = busy !== 'sync' && getAutoHint(status);
  const progress = (name, icon) =>
    busy === name ? (
      <CircularProgress size={20} color="inherit" aria-label="처리 중" />
    ) : (
      icon
    );

  return (
    <>
      <ConfigSection title="Google Drive 동기화">
        <CustomRow keywords={KEYWORDS} disablePadding sx={{ display: 'block' }}>
          {!configured && (
            <Box sx={{ p: 2 }}>
              <Alert severity="info">
                {getErrorMessage(new SyncError('notConfigured'))}
              </Alert>
            </Box>
          )}
          {configured && (
            <>
              <Row
                label="동기화할 데이터"
                icon={<ListIcon />}
                disabled={!!busy}
                onClick={handleOpenData}
              />
              <Divider />
              {linked ? (
                <Row
                  label="Google Drive 연결 해제"
                  description="연결됨. 이 브라우저의 연결만 해제하며 Drive의 데이터는 남습니다."
                  icon={progress('disconnect', <LinkOffIcon />)}
                  disabled={!!busy}
                  onClick={handleDisconnect}
                />
              ) : (
                <Row
                  label="Google Drive 연결"
                  icon={<LinkIcon />}
                  disabled={!!busy}
                  onClick={handleConnect}
                />
              )}
              {!linked && lostAlert && (
                <Box sx={{ px: 2, pb: 2 }}>{lostAlert}</Box>
              )}
              <Collapse in={linked}>
                <Divider />
                <ListItemButton
                  role="switch"
                  aria-checked={!!auto}
                  disabled={!!busy || (!auto && allExcluded)}
                  onClick={() => (auto ? clearAuto() : handleSync(true))}
                >
                  <ListItemText primary="자동 동기화" />
                  <Switch
                    checked={!!auto}
                    sx={{ pointerEvents: 'none' }}
                    slotProps={{
                      input: { tabIndex: -1, 'aria-hidden': true },
                    }}
                  />
                </ListItemButton>
                <Divider />
                <Stack sx={{ p: 2, gap: 1.5 }}>
                  {alert}
                  <Box>
                    <Typography variant="body2">
                      {busy === 'sync' && '변경사항을 확인하는 중입니다...'}
                      {busy !== 'sync' &&
                        (syncedAt
                          ? `마지막 동기화: ${formatTime(syncedAt)}`
                          : '아직 동기화하지 않았습니다.')}
                    </Typography>
                    {hint && (
                      <Typography
                        variant="body2"
                        sx={{ color: 'text.secondary' }}
                      >
                        {hint}
                      </Typography>
                    )}
                  </Box>
                  <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
                    <Button
                      variant="contained"
                      startIcon={progress('sync', <SyncIcon />)}
                      sx={buttonSx}
                      disabled={!!busy || allExcluded}
                      onClick={() => handleSync(false)}
                    >
                      지금 동기화
                    </Button>
                    <Button
                      color="error"
                      startIcon={progress('delete', <DeleteForeverIcon />)}
                      sx={{ ...buttonSx, textTransform: 'none' }}
                      disabled={!!busy}
                      onClick={handleDeleteRemote}
                    >
                      Drive 데이터 삭제
                    </Button>
                  </Stack>
                </Stack>
              </Collapse>
            </>
          )}
        </CustomRow>
      </ConfigSection>
      <DataDialog
        open={dataOpen}
        excluded={excluded}
        onToggle={handleToggle}
        onClose={() => setDataOpen(false)}
      />
      <LoginDialog
        login={login}
        onRetry={handleConnect}
        onCancel={handleCancelLogin}
      />
      {mergeDialog}
      {confirmDialog}
    </>
  );
}

SettingSync.propTypes = {
  busy: PropTypes.string,
  notice: PropTypes.shape({
    area: PropTypes.string.isRequired,
    severity: PropTypes.string.isRequired,
    message: PropTypes.string.isRequired,
  }),
  setNotice: PropTypes.func.isRequired,
  runTask: PropTypes.func.isRequired,
};

export default memo(SettingSync);

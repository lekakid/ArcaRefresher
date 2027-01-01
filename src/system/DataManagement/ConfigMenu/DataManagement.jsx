import { memo, useCallback, useRef } from 'react';
import PropTypes from 'prop-types';
import { useSelector, useStore } from 'react-redux';
import {
  Alert,
  Box,
  Button,
  ButtonGroup,
  DialogContentText,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import CleaningServicesIcon from '@mui/icons-material/CleaningServices';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import FileUploadIcon from '@mui/icons-material/FileUpload';
import RestartAltIcon from '@mui/icons-material/RestartAlt';

import { exportValues, parseBackupKey, resetValues } from 'store/storage';
import {
  applyCleanup,
  findCleanupTargets,
  readCleanupData,
} from 'store/cleanup';
import {
  applyImport,
  checkBlocked,
  planImport,
  readImportFile,
} from 'store/sync/importFile';
import { clearAllCache } from 'store/cache';
import { ConfigSection, CustomRow } from 'core/ConfigMenu/components';
import configMenuInfo from 'core/ConfigMenu/info';
import { useSnackbarAlert } from 'core/SnackbarAlert';
import { ConfirmDialog, useAsk } from 'components';
import { saveBlob } from 'func/file';

import MergeDialog from '../../SettingSync/ConfigMenu/MergeDialog';
import SettingSync from '../../SettingSync/ConfigMenu/SettingSync';
import { getModuleName } from '../../SettingSync/ConfigMenu/messages';
import UsageStats from '../../UsageStats/ConfigMenu/UsageStats';
import useTask from './useTask';

const buttonSx = { flex: { xs: '1 1 100%', sm: '0 0 auto' } };

function CleanList({ title, items }) {
  if (items.length === 0) return null;

  return (
    <Box sx={{ mt: 2, overflowWrap: 'anywhere' }}>
      <Typography variant="subtitle2" component="h3">
        {title}
      </Typography>
      <Box component="ul" sx={{ my: 0.5, pl: 2.5 }}>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </Box>
    </Box>
  );
}

CleanList.propTypes = {
  title: PropTypes.string.isRequired,
  items: PropTypes.arrayOf(PropTypes.string).isRequired,
};

// 기능별로 묶은 백업 버전
function listBackups(backups) {
  const versions = new Map();
  backups.map(parseBackupKey).forEach(({ id, version }) => {
    versions.set(id, [...(versions.get(id) ?? []), version]);
  });

  return [...versions].map(([id, list]) => {
    const names = list.sort((a, b) => a - b).map((version) => `v${version}`);
    return `${getModuleName(id)} (${names.join(', ')})`;
  });
}

function CleanContent({ targets, data }) {
  const { modules, settings, backups, unknown } = targets;

  return (
    <>
      더 이상 쓰지 않는 저장 데이터를 지웁니다. 지금 쓰는 설정은 그대로
      남습니다.
      <CleanList
        title="제거된 기능"
        items={[...new Set(modules.map(({ id }) => getModuleName(id)))]}
      />
      <CleanList
        title="제거된 설정"
        items={settings.map(
          ({ id, keys }) => `${getModuleName(id)}: ${keys.join(', ')}`,
        )}
      />
      <CleanList title="업데이트 전 백업" items={listBackups(backups)} />
      {backups.length > 0 && (
        <Box sx={{ mt: 1 }}>
          백업을 지우면 이전 버전으로 되돌렸을 때 설정을 복원할 수 없습니다.
        </Box>
      )}
      <CleanList title="지우지 않는 데이터" items={unknown} />
      <Box component="details" sx={{ mt: 2 }}>
        <Box component="summary" sx={{ cursor: 'pointer' }}>
          지울 데이터 원문
        </Box>
        <TextField
          sx={{ mt: 1 }}
          fullWidth
          multiline
          minRows={6}
          maxRows={6}
          value={data}
          slotProps={{
            htmlInput: { readOnly: true, 'aria-label': '지울 데이터' },
          }}
        />
      </Box>
    </>
  );
}

CleanContent.propTypes = {
  targets: PropTypes.shape({
    modules: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string })),
    settings: PropTypes.arrayOf(
      PropTypes.shape({
        id: PropTypes.string,
        keys: PropTypes.arrayOf(PropTypes.string),
      }),
    ),
    backups: PropTypes.arrayOf(PropTypes.string),
    unknown: PropTypes.arrayOf(PropTypes.string),
  }).isRequired,
  data: PropTypes.string.isRequired,
};

const resetContent = (
  <>
    이 브라우저에 저장된 모든 설정을 지우고 페이지를 새로고침합니다. 되돌릴 수
    없습니다.
    <ul>
      <li>뮤트, 메모, 자짤 등 추가한 목록과 임시 저장한 글도 지워집니다.</li>
      <li>Google Drive 연결이 해제됩니다. Drive에 저장한 데이터는 남습니다.</li>
    </ul>
    지금 설정을 남겨 두려면 먼저 &apos;내보내기&apos;를 이용해 주세요.
  </>
);

function DataManagement() {
  const store = useStore();
  const open = useSelector((state) => state[configMenuInfo.id].open);
  const inputRef = useRef(null);
  const setSnack = useSnackbarAlert();
  const { busy, notice, setNotice, runTask } = useTask(open);
  const [confirm, confirmDialog] = useAsk(ConfirmDialog);
  const [chooseItems, mergeDialog] = useAsk(MergeDialog);

  const handleCleaner = useCallback(() => {
    runTask('clean', 'delete', async (signal) => {
      checkBlocked();
      const targets = findCleanupTargets(store.getState());
      const { modules, settings, backups } = targets;
      if (modules.length + settings.length + backups.length === 0) {
        setSnack({ type: 'info', msg: '정리할 데이터가 없습니다.' });
        return;
      }

      const data = JSON.stringify(readCleanupData(store.getState(), targets));
      const accepted = await confirm(
        {
          title: '데이터 정리',
          content: (
            <DialogContentText component="div">
              <CleanContent targets={targets} data={data} />
            </DialogContentText>
          ),
          maxWidth: 'xs',
          buttonList: [
            { label: '취소', value: false, key: 'Escape' },
            { label: '정리', value: true, variant: 'contained' },
          ],
        },
        signal,
      );
      if (!accepted) return;

      applyCleanup(store, targets);
      setSnack({ type: 'success', msg: '정리했습니다.' });
    });
  }, [runTask, store, confirm, setSnack]);

  const handleReset = useCallback(() => {
    runTask('reset', 'delete', async (signal) => {
      const accepted = await confirm(
        {
          title: '설정 초기화',
          content: (
            <DialogContentText component="div">
              {resetContent}
            </DialogContentText>
          ),
          maxWidth: 'xs',
          buttonList: [
            { label: '취소', value: false, key: 'Escape' },
            {
              label: '초기화',
              value: true,
              variant: 'contained',
              color: 'error',
            },
          ],
        },
        signal,
      );
      if (!accepted) return;

      resetValues();
      await clearAllCache();
      window.location.reload();
    });
  }, [runTask, confirm]);

  const handleImport = useCallback(() => {
    inputRef.current.click();
  }, []);

  const handleFileSelect = useCallback(
    (e) => {
      const input = e.target;
      const file = input.files[0];
      // 같은 파일을 다시 골라도 change가 일어나게 한다
      input.value = '';
      if (!file) return;

      runTask('import', 'file', async (signal) => {
        const imported = readImportFile(await file.text());
        if (signal.aborted) return;

        const { items, skipped, failed } = planImport(store, imported);
        const notices = [
          [skipped, '더 새 버전에서 내보낸 설정이라 건너뛴 기능'],
          [failed, '너무 오래되었거나 손상되어 읽지 못한 기능'],
        ];
        const skippedText = notices
          .filter(([ids]) => ids.length > 0)
          .map(
            ([ids, label]) => `${label}: ${ids.map(getModuleName).join(', ')}`,
          )
          .join(' / ');
        const warn = (message) =>
          setNotice({ area: 'file', severity: 'warning', message });

        if (items.length === 0) {
          setSnack({ type: 'info', msg: '바뀐 설정이 없습니다.' });
          if (skippedText) warn(skippedText);
          return;
        }

        const choices = await chooseItems({ items, source: 'file' }, signal);
        if (!choices) return;

        applyImport(store, imported, choices);
        if (skippedText) warn(`설정을 가져왔습니다. ${skippedText}`);
        else setSnack({ type: 'success', msg: '설정을 가져왔습니다.' });
      });
    },
    [runTask, store, chooseItems, setNotice, setSnack],
  );

  const handleExport = useCallback(() => {
    const data = exportValues();
    const blob = new Blob([data], { type: 'text/plain' });
    saveBlob(blob, 'setting.txt');
  }, []);

  return (
    <>
      <SettingSync
        busy={busy}
        notice={notice}
        setNotice={setNotice}
        runTask={runTask}
      />
      <UsageStats />
      <ConfigSection title="설정 파일">
        <CustomRow keywords={['설정 파일', '가져오기', '내보내기', '백업']}>
          <Stack sx={{ width: '100%', gap: 1.5, py: 1 }}>
            {notice?.area === 'file' && (
              <Alert severity={notice.severity}>{notice.message}</Alert>
            )}
            <ButtonGroup sx={{ width: { xs: '100%', sm: 'fit-content' } }}>
              <Button
                startIcon={<FileDownloadIcon />}
                sx={{ flex: { xs: 1, sm: '0 0 auto' } }}
                disabled={!!busy}
                onClick={handleImport}
              >
                가져오기
              </Button>
              <Button
                startIcon={<FileUploadIcon />}
                sx={{ flex: { xs: 1, sm: '0 0 auto' } }}
                onClick={handleExport}
              >
                내보내기
              </Button>
            </ButtonGroup>
            <input
              ref={inputRef}
              type="file"
              accept="text/plain"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
            />
          </Stack>
        </CustomRow>
      </ConfigSection>
      <ConfigSection title="데이터 삭제">
        <CustomRow keywords={['데이터 삭제', '데이터 정리', '설정 초기화']}>
          {notice?.area === 'delete' && (
            <Alert severity={notice.severity} sx={{ width: '100%', mt: 1 }}>
              {notice.message}
            </Alert>
          )}
          <Stack
            direction="row"
            sx={{ width: '100%', flexWrap: 'wrap', gap: 1, py: 1 }}
          >
            <Button
              startIcon={<CleaningServicesIcon />}
              sx={buttonSx}
              disabled={!!busy}
              onClick={handleCleaner}
            >
              정리
            </Button>
            <Button
              color="error"
              startIcon={<RestartAltIcon />}
              sx={buttonSx}
              disabled={!!busy}
              onClick={handleReset}
            >
              초기화
            </Button>
          </Stack>
        </CustomRow>
      </ConfigSection>
      {mergeDialog}
      {confirmDialog}
    </>
  );
}

export default memo(DataManagement);

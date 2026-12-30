import { GM_deleteValue, GM_getValue, GM_listValues } from '$';
import { memo, useCallback, useRef } from 'react';
import PropTypes from 'prop-types';
import { useSelector, useStore } from 'react-redux';
import {
  Alert,
  Button,
  ButtonGroup,
  DialogContentText,
  Stack,
  TextField,
} from '@mui/material';
import CleaningServicesIcon from '@mui/icons-material/CleaningServices';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import FileUploadIcon from '@mui/icons-material/FileUpload';
import RestartAltIcon from '@mui/icons-material/RestartAlt';

import { exportValues, resetValues } from 'store/storage';
import { isLocalKey } from 'store/sync/localData';
import { applyImport, planImport, readImportFile } from 'store/sync/importFile';
import { clearAllCache } from 'store/cache';
import { ConfigSection, CustomRow } from 'core/ConfigMenu/component';
import configMenuInfo from 'core/ConfigMenu/info';
import { useSnackbarAlert } from 'core/SnackbarAlert';
import { ConfirmDialog, useAsk } from 'component';
import { saveBlob } from 'func/download';

import MergeDialog from '../../SettingSync/ConfigMenu/MergeDialog';
import SettingSync from '../../SettingSync/ConfigMenu/SettingSync';
import { getModuleName } from '../../SettingSync/ConfigMenu/messages';
import useTask from './useTask';

const moduleInfos = import.meta.glob(
  [
    '/src/core/*/info.jsx',
    '/src/system/*/info.jsx',
    '/src/feature/*/*/info.jsx',
    '!/src/feature/_*/**',
  ],
  { eager: true, import: 'default' },
);
const idList = Object.values(moduleInfos).map(({ id }) => id);

const buttonSx = { flex: { xs: '1 1 100%', sm: '0 0 auto' } };

function CleanContent({ data }) {
  return (
    <>
      더 이상 쓰지 않는 기능의 저장 데이터와 업데이트 전 백업을 지웁니다. 지금
      쓰는 설정은 그대로 남습니다.
      <br />
      <br />
      _v0, _v1 등이 붙은 데이터가 백업입니다. 지우면 이전 버전으로 되돌렸을 때
      설정을 복원할 수 없습니다.
      <TextField
        sx={{ mt: 2 }}
        fullWidth
        multiline
        minRows={6}
        maxRows={6}
        value={data}
        slotProps={{
          htmlInput: { readOnly: true, 'aria-label': '지울 데이터' },
        }}
      />
    </>
  );
}

CleanContent.propTypes = {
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
      const uselessKeys = GM_listValues().filter(
        (key) => !isLocalKey(key) && !idList.includes(key),
      );
      if (uselessKeys.length === 0) {
        setSnack({ type: 'info', msg: '정리할 데이터가 없습니다.' });
        return;
      }

      const data = JSON.stringify(
        Object.fromEntries(uselessKeys.map((key) => [key, GM_getValue(key)])),
      );
      const accepted = await confirm(
        {
          title: '데이터 정리',
          content: (
            <DialogContentText component="div">
              <CleanContent data={data} />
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

      uselessKeys.forEach((key) => GM_deleteValue(key));
      setSnack({ type: 'success', msg: '정리했습니다.' });
    });
  }, [runTask, confirm, setSnack]);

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

        const { items, skipped } = planImport(store, imported);
        const skippedText =
          skipped.length > 0
            ? `더 새 버전에서 내보낸 설정이라 건너뛴 기능: ${skipped.map(getModuleName).join(', ')}`
            : null;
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

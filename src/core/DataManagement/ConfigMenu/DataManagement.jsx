import { GM_deleteValue, GM_getValue, GM_listValues } from '$';
import { useCallback, useRef, memo } from 'react';
import { ListItemText, TextField, Typography } from '@mui/material';
import LaunchIcon from '@mui/icons-material/Launch';

import {
  INSTALL_ID_KEY,
  importValues,
  exportValues,
  resetValues,
} from 'store/storage';
import { clearAllCache } from 'store/cache';
import { ConfigSection, BaseRow } from 'core/ConfigMenu/component';
import { useConfirm } from 'component';
import { saveBlob } from 'func/download';

const moduleInfos = import.meta.glob(
  ['/src/core/*/info.jsx', '/src/feature/*/*/info.jsx', '!/src/feature/_*/**'],
  { eager: true, import: 'default' },
);
const idList = Object.values(moduleInfos).map(({ id }) => id);

function DataManagement() {
  const inputRef = useRef();
  const [confirm, confirmDialog] = useConfirm();

  const handleCleaner = useCallback(async () => {
    const keys = GM_listValues();
    const uselessKeys = keys.filter(
      (key) => key !== INSTALL_ID_KEY && !idList.includes(key),
    );
    const uselessData = uselessKeys.reduce(
      (acc, key) => ({ ...acc, [key]: GM_getValue(key) }),
      {},
    );

    const result = await confirm({
      title: '정리하기 전에...',
      content: (
        <>
          <Typography>다음 데이터들을 삭제합니다.</Typography>
          <Typography variant="caption">
            _v0, _v1 등의 이름을 가진 데이터는 업데이트 전 백업입니다. 삭제하면
            이전 버전으로 되돌렸을 때 복원할 수 없습니다.
          </Typography>
          <TextField
            sx={{ my: 2 }}
            fullWidth
            multiline
            minRows={6}
            maxRows={6}
            value={JSON.stringify(uselessData)}
          />
        </>
      ),
    });
    if (!result) return;

    uselessKeys.forEach((key) => GM_deleteValue(key));
  }, [confirm]);

  const handleImport = useCallback(() => {
    inputRef.current.click();
  }, []);

  const handleFileSelect = useCallback((e) => {
    const input = e.target;
    (async () => {
      try {
        const data = await input.files[0].text();
        importValues(data);

        window.location.reload();
      } catch (error) {
        console.error(error);
      } finally {
        input.value = '';
      }
    })();
  }, []);

  const handleExport = useCallback(() => {
    const data = exportValues();
    const blob = new Blob([data], { type: 'text/plain' });
    saveBlob(blob, 'setting.txt');
  }, []);

  const handleReset = useCallback(async () => {
    const result = await confirm({
      title: '초기화 재확인',
      content: '모든 설정을 초기화하시겠습니까?',
    });
    if (!result) return;

    resetValues();
    await clearAllCache();
    window.location.reload();
  }, [confirm]);

  return (
    <>
      <ConfigSection title="데이터 정리">
        <BaseRow
          header={<ListItemText primary="데이터 정리" />}
          onClick={handleCleaner}
        >
          <LaunchIcon />
        </BaseRow>
      </ConfigSection>
      <ConfigSection title="설정 관리">
        <BaseRow
          divider
          header={
            <ListItemText
              primary="설정 가져오기"
              secondary="⚠ 페이지가 새로고침됩니다."
            />
          }
          onClick={handleImport}
        >
          <LaunchIcon />
          <input
            ref={inputRef}
            type="file"
            accept="text/plain"
            onChange={handleFileSelect}
            style={{ display: 'none' }}
          />
        </BaseRow>
        <BaseRow
          divider
          header={<ListItemText primary="설정 내보내기" />}
          onClick={handleExport}
        >
          <LaunchIcon />
        </BaseRow>
        <BaseRow
          divider
          header={<ListItemText primary="설정 초기화" />}
          onClick={handleReset}
        >
          <LaunchIcon />
        </BaseRow>
      </ConfigSection>
      {confirmDialog}
    </>
  );
}

export default memo(DataManagement);

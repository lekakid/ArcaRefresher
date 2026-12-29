import { GM_info, GM_openInTab } from '$';
import { useCallback, useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from '@mui/material';

import { fetchChangeLog, pickChangeLog } from './changeLog';
import { compare, getChangeLogUrl } from './func';
import info from './info';
import { closeChangeLog } from './slice';

function ChangeLogContent({ open, since, onRetry }) {
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!open) return undefined;

    // 창을 닫거나 다시 시도한 뒤에 온 응답은 버린다
    let active = true;
    fetchChangeLog().then(
      (list) => {
        if (active) setResult({ list });
      },
      (error) => {
        console.warn('[VersionInfo] 변경사항 요청 실패', error);
        if (active) setResult({ error });
      },
    );
    return () => {
      active = false;
    };
  }, [open]);

  if (!result) {
    return (
      <Box sx={{ textAlign: 'center', paddingY: 2 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (result.error) {
    return (
      <Stack sx={{ alignItems: 'center', gap: 1 }}>
        <Typography>변경사항을 불러오지 못했습니다.</Typography>
        <Button variant="outlined" onClick={onRetry}>
          다시 시도
        </Button>
      </Stack>
    );
  }

  const installed = GM_info.script.version;
  const preview = installed.includes('nightly') || import.meta.env.DEV;
  const list = pickChangeLog(result.list, installed, preview);
  // next는 preview일 때만 목록에 남는다
  const found = list.some(
    ({ version }) =>
      version === 'next' || compare(version, installed).diff === 0,
  );

  return (
    <Stack sx={{ gap: 3 }}>
      {!found && (
        <Typography sx={{ color: 'text.secondary' }}>
          {`설치된 버전(${installed})의 변경사항이 아직 없습니다.`}
        </Typography>
      )}
      {list.map(({ version, sections }, index) => (
        // 파일에 같은 제목이 두 번 있을 수 있어 순번을 키로 쓴다
        <Box key={index}>
          <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
            <Typography variant="h6">
              {version === 'next' ? '다음 버전(개발 중)' : version}
            </Typography>
            {version !== 'next' &&
              since &&
              compare(version, since).diff > 0 && (
                <Chip size="small" color="primary" label="새로움" />
              )}
          </Stack>
          {sections.map(({ title, items }, sectionIndex) => (
            <Box key={sectionIndex} sx={{ marginTop: 1 }}>
              {title && <Typography variant="subtitle2">{title}</Typography>}
              <Box component="ul" sx={{ marginY: 0.5, paddingLeft: 3 }}>
                {items.map((item, itemIndex) => (
                  <Typography key={itemIndex} component="li" variant="body2">
                    {item}
                  </Typography>
                ))}
              </Box>
            </Box>
          ))}
        </Box>
      ))}
    </Stack>
  );
}

ChangeLogContent.propTypes = {
  open: PropTypes.bool.isRequired,
  since: PropTypes.string.isRequired,
  onRetry: PropTypes.func.isRequired,
};

export default function ChangeLogDialog() {
  const dispatch = useDispatch();
  const { open, since } = useSelector((state) => state[info.id].changeLog);
  // 다시 시도할 때 내용을 새로 마운트한다
  const [attempt, setAttempt] = useState(0);

  const handleClose = useCallback(() => {
    dispatch(closeChangeLog());
  }, [dispatch]);

  const handleRetry = useCallback(() => {
    setAttempt((count) => count + 1);
  }, []);

  const handleDetail = useCallback(() => {
    GM_openInTab(getChangeLogUrl(GM_info.script.version));
  }, []);

  return (
    <Dialog
      fullWidth
      maxWidth="sm"
      // 설정 창 위에 띄운다
      sx={{ zIndex: (theme) => theme.zIndex.modal + 1 }}
      onKeyDown={(e) => e.stopPropagation()}
      open={open}
      onClose={handleClose}
    >
      <DialogTitle>변경사항</DialogTitle>
      <DialogContent dividers>
        <ChangeLogContent
          key={attempt}
          open={open}
          since={since}
          onRetry={handleRetry}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={handleDetail}>자세히 보기</Button>
        <Button variant="contained" onClick={handleClose}>
          닫기
        </Button>
      </DialogActions>
    </Dialog>
  );
}

import { useCallback, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import PropTypes from 'prop-types';
import {
  Box,
  IconButton,
  LinearProgress,
  Paper,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';

import RefresherIcon from 'core/ConfigMenu/internal/RefresherIcon';

import { closeDownload, setPopupOpen } from '../slice';
import info from '../info';
import DownloadPopupFab from './DownloadPopupFab';
import DownloadPopupList from './DownloadPopupList';
import { selectFailCount, selectOkCount, selectPercent } from './popupSelector';
import { progressSx } from './popupStyle';

function getTitle(status, failCount) {
  switch (status) {
    case 'running':
      return '이미지 받는 중';
    case 'saving':
      return '저장하는 중';
    case 'done':
      return failCount > 0 ? '일부만 저장했습니다' : '저장했습니다';
    case 'failed':
      return '다운로드 실패';
    default:
      return '';
  }
}

function getSummary({ status, fileName, okCount, failCount }) {
  const extension = fileName.split('.').pop().toUpperCase();

  if (okCount === 0) {
    return `받은 이미지가 없어 ${extension} 파일을 만들지 않았습니다.`;
  }
  if (status === 'failed') {
    return '파일을 저장하지 못했습니다. 다시 시도해 주세요.';
  }
  if (failCount > 0) {
    return `받은 이미지 ${okCount}장만 ${extension} 파일에 담았습니다.`;
  }
  return fileName;
}

function TotalProgress({ error }) {
  const percent = useSelector(selectPercent);

  return (
    <LinearProgress
      color={error ? 'error' : 'primary'}
      variant="determinate"
      value={percent}
      aria-label="전체 진행률"
      sx={progressSx}
    />
  );
}

TotalProgress.propTypes = {
  error: PropTypes.bool.isRequired,
};

function DownloadPopup() {
  const dispatch = useDispatch();
  const status = useSelector((state) => state[info.id].download?.status);
  const fileName = useSelector((state) => state[info.id].download?.fileName);
  const length = useSelector(
    (state) => state[info.id].download?.items.length ?? 0,
  );
  const open = useSelector((state) => state[info.id].popupOpen);
  const okCount = useSelector(selectOkCount);
  const failCount = useSelector(selectFailCount);

  // 접기/펼치기를 누른 경우에만 바뀐 버튼으로 포커스를 옮긴다.
  const moveFocusRef = useRef(false);
  const toggleRef = useCallback((node) => {
    if (!node || !moveFocusRef.current) return;
    moveFocusRef.current = false;
    node.focus({ preventScroll: true });
  }, []);

  const toggle = (next) => {
    moveFocusRef.current = true;
    dispatch(setPopupOpen(next));
  };

  const title = getTitle(status, failCount);
  const count = `${okCount} / ${length}장${
    failCount > 0 ? ` · 실패 ${failCount}장` : ''
  }`;
  const ended = status === 'done' || status === 'failed';
  // 이미지는 순서대로 받으므로 처리한 장수가 현재 순번이다.
  const current = Math.max(Math.min(okCount + failCount, length - 1), 0);

  let content = null;
  if (status && !open) {
    content = (
      <DownloadPopupFab
        ref={toggleRef}
        label={`다운로드 창 펼치기, ${title}, ${count}`}
        badge={
          ended && failCount > 0 ? `실패 ${failCount}` : `${okCount}/${length}`
        }
        current={current}
        ended={ended}
        error={ended && (status === 'failed' || failCount > 0)}
        onClick={() => toggle(true)}
      />
    );
  } else if (status) {
    content = (
      <Paper
        component="section"
        aria-label="이미지 다운로드"
        elevation={8}
        sx={{
          position: 'fixed',
          right: 16,
          bottom: 64,
          zIndex: (theme) => theme.zIndex.speedDial,
          width: 340,
          maxWidth: 'calc(100vw - 32px)',
          borderRadius: 2,
          overflow: 'hidden',
        }}
      >
        <Box
          sx={{ display: 'flex', alignItems: 'center', gap: 0.5, p: 1, pl: 2 }}
        >
          <RefresherIcon
            width={24}
            height={24}
            style={{ flex: 'none', marginRight: 8 }}
          />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {title}
            </Typography>
            <Typography
              variant="caption"
              sx={{
                display: 'block',
                color: 'text.secondary',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              리프레셔 · {count}
            </Typography>
          </Box>
          <IconButton
            ref={toggleRef}
            aria-label="접기"
            title="접기"
            aria-expanded
            onClick={() => toggle(false)}
          >
            <KeyboardArrowDownIcon fontSize="small" />
          </IconButton>
          {ended && (
            <IconButton
              aria-label="팝업 없애기"
              title="팝업 없애기"
              onClick={() => dispatch(closeDownload())}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          )}
        </Box>
        <TotalProgress error={status === 'failed'} />
        <DownloadPopupList length={length} current={current} />
        {ended && (
          <Typography
            variant="body2"
            sx={{
              px: 2,
              py: 1.5,
              borderTop: 1,
              borderColor: 'divider',
              color: 'text.secondary',
              wordBreak: 'break-all',
            }}
          >
            {getSummary({ status, fileName, okCount, failCount })}
          </Typography>
        )}
      </Paper>
    );
  }

  return (
    <>
      {/* 상태 제목이 바뀔 때만 읽히도록 항상 유지하는 알림 영역 */}
      <Box
        role="status"
        sx={{
          position: 'fixed',
          width: '1px',
          height: '1px',
          overflow: 'hidden',
          clip: 'rect(0 0 0 0)',
          whiteSpace: 'nowrap',
        }}
      >
        {title}
      </Box>
      {content}
    </>
  );
}

export default DownloadPopup;

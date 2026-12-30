import { useEffect, useId, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Typography,
  useMediaQuery,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import VisibilityIcon from '@mui/icons-material/Visibility';

import { downloadBlob } from 'func/http';

import { createUrlRefresher } from '../ImageDownloader/Util';
import CopyButton from './CopyButton';
import LongText from './LongText';
import NodeDialog from './NodeDialog';
import { parseHidden, parseMetadata } from './parser';

const LOADING = 'loading';
// EXIF 구역을 보인 채 숨은 정보를 찾는 중
const SEARCHING = 'searching';
const DONE = 'done';
const DOWNLOAD_ERROR = 'downloadError';
const PARSE_ERROR = 'parseError';

function formatSize(text) {
  const { size } = new Blob([text]);
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 / 1024).toFixed(2)} MB`;
}

const isPng = (url) =>
  new URL(url, window.location.href).pathname.toLowerCase().endsWith('.png');

// 오래 걸리는 작업 전에 화면이 그려질 기회를 준다.
const nextPaint = () =>
  new Promise((resolve) => {
    requestAnimationFrame(() => setTimeout(resolve));
  });

function Section({ section }) {
  const { type, title, text, fields, nodes } = section;
  const [viewing, setViewing] = useState(false);

  return (
    <Box component="section">
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          mb: 0.5,
        }}
      >
        <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
          <Typography variant="subtitle2">{title}</Typography>
          {(type === 'copy' || type === 'nodes') && (
            <Typography variant="body2" color="text.secondary">
              {formatSize(text)}
            </Typography>
          )}
        </Box>
        <Box sx={{ display: 'flex', flexShrink: 0, gap: 1 }}>
          {type === 'nodes' && (
            <Button
              size="small"
              variant="outlined"
              startIcon={<VisibilityIcon />}
              aria-label={`${title} 보기`}
              aria-haspopup="dialog"
              onClick={() => setViewing(true)}
            >
              보기
            </Button>
          )}
          {type !== 'fields' && <CopyButton title={title} text={text} />}
        </Box>
      </Box>
      {type === 'nodes' && (
        <NodeDialog
          open={viewing}
          title={title}
          text={text}
          nodes={nodes}
          onClose={() => setViewing(false)}
        />
      )}
      {type === 'text' && (
        <LongText
          text={text}
          sx={{ p: 1, borderRadius: 1, backgroundColor: 'action.hover' }}
        />
      )}
      {type === 'fields' && (
        <Box
          component="dl"
          sx={{
            display: 'grid',
            gridTemplateColumns: 'fit-content(40%) 1fr',
            columnGap: 2,
            rowGap: 0.5,
            m: 0,
          }}
        >
          {fields.map(({ label, value }, index) => (
            // 목록은 바뀌지 않고 라벨은 겹칠 수 있다.
            <Box key={index} sx={{ display: 'contents' }}>
              <Typography
                component="dt"
                variant="body2"
                color="text.secondary"
                sx={{ overflowWrap: 'anywhere' }}
              >
                {label}
              </Typography>
              <Box component="dd" sx={{ m: 0, minWidth: 0 }}>
                <LongText text={value} />
              </Box>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}

Section.propTypes = {
  section: PropTypes.shape({
    type: PropTypes.oneOf(['text', 'fields', 'copy', 'nodes']).isRequired,
    title: PropTypes.string.isRequired,
    text: PropTypes.string,
    nodes: PropTypes.array,
    fields: PropTypes.arrayOf(
      PropTypes.shape({
        label: PropTypes.string.isRequired,
        value: PropTypes.string.isRequired,
      }),
    ),
  }).isRequired,
};

function MetadataContent({ open, url }) {
  // 다시 시도할 때마다 늘려 새로 받게 한다.
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ status: LOADING, sections: [] });

  useEffect(() => {
    // 닫는 중에는 화면을 그대로 둔다.
    if (!open) return undefined;

    let cancelled = false;
    const finish = (status, sections = []) => {
      if (!cancelled) setResult({ status, sections });
    };

    (async () => {
      let blob;
      try {
        if (!url) throw new Error('이미지 주소가 없음');
        blob = await downloadBlob(url, {
          refreshUrl: createUrlRefresher().refresh,
        });
      } catch (error) {
        console.warn('[ExifExplorer] 이미지 받기 실패', url, error);
        finish(DOWNLOAD_ERROR);
        return;
      }
      if (cancelled) return;

      let metadata;
      try {
        metadata = await parseMetadata(blob);
      } catch (error) {
        console.warn('[ExifExplorer] 이미지 정보 해석 실패', url, error);
        finish(PARSE_ERROR);
        return;
      }

      const { sections, hasAi, hasAlpha } = metadata;
      if (hasAi || !hasAlpha || !isPng(url)) {
        finish(DONE, sections);
        return;
      }

      // 보일 구역이 없으면 '정보 없음'이 잠깐 나오지 않게 로딩을 유지한다.
      if (sections.length) finish(SEARCHING, sections);
      await nextPaint();
      if (cancelled) return;

      try {
        const hidden = await parseHidden(blob);
        finish(DONE, [...hidden, ...sections]);
      } catch (error) {
        console.warn('[ExifExplorer] 숨은 정보 읽기 실패', url, error);
        finish(sections.length ? DONE : PARSE_ERROR, sections);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, url, attempt]);

  const handleRetry = () => {
    setResult({ status: LOADING, sections: [] });
    setAttempt((value) => value + 1);
  };

  const { status, sections } = result;

  if (status === LOADING) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
        <CircularProgress aria-label="이미지 정보를 읽는 중" />
      </Box>
    );
  }
  if (status === DOWNLOAD_ERROR) {
    return (
      <Stack spacing={2} sx={{ alignItems: 'center', py: 2 }}>
        <Typography>이미지를 받지 못했습니다.</Typography>
        <Button variant="contained" onClick={handleRetry}>
          다시 시도
        </Button>
      </Stack>
    );
  }
  if (status === PARSE_ERROR) {
    return <Typography>이미지 정보를 읽지 못했습니다.</Typography>;
  }
  if (sections.length === 0) {
    return <Typography>표시용 이미지에서 정보를 찾지 못했습니다.</Typography>;
  }

  return (
    <Stack spacing={2}>
      {status === SEARCHING && (
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <CircularProgress size={20} aria-label="숨은 정보를 찾는 중" />
        </Box>
      )}
      {sections.map((section, index) => (
        // 구역은 앞에만 추가되고 제목은 겹칠 수 있어 뒤에서부터 센다.
        <Section key={sections.length - index} section={section} />
      ))}
    </Stack>
  );
}

MetadataContent.propTypes = {
  open: PropTypes.bool.isRequired,
  url: PropTypes.string.isRequired,
};

function ExifDialog({ open, session, url, onClose }) {
  const titleId = useId();
  const mobile = useMediaQuery((theme) => theme.breakpoints.down('md'));

  return (
    <Dialog
      fullWidth
      fullScreen={mobile}
      maxWidth="sm"
      open={open}
      onClose={onClose}
      aria-labelledby={titleId}
      // 우클릭 메뉴의 글자 이동과 단축키로 전달하지 않음
      onKeyDown={(e) => e.stopPropagation()}
    >
      <DialogTitle
        // 지정하지 않으면 titleId가 여기에도 붙어 버튼까지 창 이름이 된다.
        id={`${titleId}-bar`}
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          pr: 1.5,
        }}
      >
        <span id={titleId}>EXIF 정보</span>
        <IconButton aria-label="닫기" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <MetadataContent key={session} open={open} url={url} />
      </DialogContent>
    </Dialog>
  );
}

ExifDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  session: PropTypes.number.isRequired,
  url: PropTypes.string.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default ExifDialog;

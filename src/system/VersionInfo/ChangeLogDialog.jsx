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
import CoffeeIcon from '@mui/icons-material/Coffee';

import { SUPPORT_URL } from 'constants/link';

import { fetchChangeLog, isPreview, pickChangeLog } from './changeLog';
import { compare } from './func';
import info from './info';
import { $setCheckedVersion, closeChangeLog } from './slice';

function ChangeLogImage({ src, alt }) {
  const [status, setStatus] = useState('loading');

  if (status === 'error') {
    return (
      <Typography
        variant="body2"
        sx={{ marginY: 1, color: 'text.secondary' }}
      >{`이미지를 불러오지 못했습니다: ${alt}`}</Typography>
    );
  }

  return (
    <Box
      component="img"
      // 화면에 가까워질 때만 받는다. src보다 먼저 지정해야 한다
      loading="lazy"
      referrerPolicy="no-referrer"
      src={src}
      alt={alt}
      onLoad={() => setStatus('done')}
      onError={() => setStatus('error')}
      sx={{
        display: 'block',
        maxWidth: '100%',
        marginY: 1,
        border: 1,
        borderColor: 'divider',
        borderRadius: 1,
        // 받기 전에 높이가 0이면 모든 이미지가 화면 안에 들어와 한꺼번에 받는다
        ...(status === 'loading' && { width: '100%', height: 300 }),
      }}
    />
  );
}

ChangeLogImage.propTypes = {
  src: PropTypes.string.isRequired,
  alt: PropTypes.string.isRequired,
};

function ChangeLogBlock({ type, text, src }) {
  switch (type) {
    case 'heading':
      return (
        <Typography
          component="h4"
          variant="body2"
          sx={{ marginTop: 2, marginBottom: 0.5, fontWeight: 'bold' }}
        >
          {text}
        </Typography>
      );
    case 'item':
      return (
        <Typography
          variant="body2"
          sx={{ display: 'list-item', marginLeft: 3, marginY: 0.5 }}
        >
          {text}
        </Typography>
      );
    case 'image':
      return <ChangeLogImage src={src} alt={text} />;
    default:
      return (
        <Typography variant="body2" sx={{ marginY: 1 }}>
          {text}
        </Typography>
      );
  }
}

ChangeLogBlock.propTypes = {
  type: PropTypes.oneOf(['heading', 'item', 'image', 'text']).isRequired,
  text: PropTypes.string.isRequired,
  src: PropTypes.string,
};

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

  const list = pickChangeLog(result.list, GM_info.script.version, isPreview());
  return <ChangeLogList list={list} since={since} />;
}

ChangeLogContent.propTypes = {
  open: PropTypes.bool.isRequired,
  since: PropTypes.string.isRequired,
  onRetry: PropTypes.func.isRequired,
};

// since가 없으면 '신규'를 표시하지 않는다
function ChangeLogList({ list, since }) {
  const installed = GM_info.script.version;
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
              {version === 'next' ? 'Nightly' : version}
            </Typography>
            {version !== 'next' &&
              since &&
              compare(version, since).diff > 0 && (
                <Chip size="small" color="primary" label="신규" />
              )}
          </Stack>
          {sections.map(({ title, blocks }, sectionIndex) => (
            <Box key={sectionIndex} sx={{ marginTop: 1 }}>
              {title && (
                <Typography
                  component="h3"
                  variant="body1"
                  sx={{ fontSize: '1.125rem', fontWeight: 'bold' }}
                >
                  {title}
                </Typography>
              )}
              {blocks.map((block, blockIndex) => (
                <ChangeLogBlock key={blockIndex} {...block} />
              ))}
            </Box>
          ))}
        </Box>
      ))}
    </Stack>
  );
}

ChangeLogList.propTypes = {
  list: PropTypes.arrayOf(
    PropTypes.shape({
      version: PropTypes.string.isRequired,
      sections: PropTypes.arrayOf(PropTypes.object).isRequired,
    }),
  ).isRequired,
  since: PropTypes.string,
};

export default function ChangeLogDialog() {
  const dispatch = useDispatch();
  const { open, since, list } = useSelector(
    (state) => state[info.id].changeLog,
  );
  const lastVersion = useSelector(
    (state) => state[info.id].storage.lastVersion,
  );
  // 다시 시도할 때 내용을 새로 마운트한다
  const [attempt, setAttempt] = useState(0);

  const handleClose = useCallback(() => {
    dispatch(closeChangeLog());
    // 자동으로 연 창은 닫을 때 확인 처리한다. 저장이 중단된 탭은 제외한다
    if (list && lastVersion === GM_info.script.version) {
      dispatch($setCheckedVersion(GM_info.script.version));
    }
  }, [list, lastVersion, dispatch]);

  const handleRetry = useCallback(() => {
    setAttempt((count) => count + 1);
  }, []);

  return (
    <Dialog
      fullWidth
      maxWidth="sm"
      // 설정 창 위에 띄운다
      sx={{ zIndex: (theme) => theme.zIndex.modal + 1 }}
      open={open}
      onClose={handleClose}
    >
      <DialogTitle>변경사항</DialogTitle>
      <DialogContent dividers>
        {list ? (
          <ChangeLogList list={list} />
        ) : (
          <ChangeLogContent
            key={attempt}
            open={open}
            since={since}
            onRetry={handleRetry}
          />
        )}
      </DialogContent>
      <DialogActions>
        <Button
          variant="contained"
          disableElevation
          startIcon={<CoffeeIcon />}
          sx={{
            marginRight: 'auto',
            bgcolor: '#ffdd00',
            color: '#222',
            '&:hover': { bgcolor: '#f2d200' },
          }}
          onClick={() => GM_openInTab(SUPPORT_URL)}
        >
          커피 한 잔
        </Button>
        <Button variant="contained" onClick={handleClose}>
          닫기
        </Button>
      </DialogActions>
    </Dialog>
  );
}

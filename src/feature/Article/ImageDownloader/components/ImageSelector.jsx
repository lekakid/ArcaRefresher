import { memo, useCallback, useEffect, useId, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import PropTypes from 'prop-types';
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogContentText,
  Divider,
  IconButton,
  Switch,
  Toolbar,
  Typography,
  useMediaQuery,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import FileDownloadIcon from '@mui/icons-material/FileDownload';

import {
  ActionButton,
  ImageCard,
  ImageGrid,
  SelectAllButton,
  SelectionBar,
} from 'components';
import { blockNotices } from 'components/Notice';
import {
  ARTICLE_EMOTICON,
  ARTICLE_GIFS,
  ARTICLE_IMAGES,
} from 'constants/selector';
import RefresherIcon from 'core/ConfigMenu/internal/RefresherIcon';
import { markUsed } from 'store/usage';

import EmoticonInfo from '../func/EmoticonInfo';
import ImageInfo from '../func/ImageInfo';
import { $set, setOpen } from '../slice';
import info from '../info';
import QueuedImage from './QueuedImage';

function mapDownloadInfo(arr, type) {
  if (type === undefined) {
    throw new Error('[mapDownloadInfo] type 미지정');
  }

  return arr
    .map((i) => {
      try {
        switch (type) {
          case 'image':
            return new ImageInfo(i);
          case 'emoticon':
            return new EmoticonInfo(i);
          default:
            return null;
        }
      } catch (error) {
        console.warn(error);
        return null;
      }
    })
    .filter((i) => i);
}

// 같은 이미지가 여러 번 있을 수 있어 순번을 선택 키로 쓴다.
const allKeys = (list) => new Set(list.map((_, index) => String(index)));

const SelectorCard = memo(function SelectorCard({
  index,
  src,
  selected,
  onToggle,
}) {
  return (
    <ImageCard
      id={String(index)}
      selected={selected}
      onToggle={onToggle}
      checkboxLabel={`${index + 1}번 이미지 선택`}
    >
      <QueuedImage src={src} alt="" />
    </ImageCard>
  );
});

SelectorCard.propTypes = {
  index: PropTypes.number.isRequired,
  src: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(URL)]),
  selected: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
};

function ImageSelector({ open, onConfirm }) {
  const dispatch = useDispatch();
  // 전체 화면과 모바일 배치를 함께 정하는 기준
  const mobile = useMediaQuery((theme) => theme.breakpoints.down('md'));
  const titleId = useId();

  const {
    // 동작 설정
    bulkOrigin,
  } = useSelector((state) => state[info.id].storage);

  const [data, setData] = useState(undefined);
  const [selection, setSelection] = useState(() => new Set());
  // 원본 여부는 창을 열 때마다 저장값에서 시작하고, 다운로드할 때만 저장한다.
  const [origin, setOrigin] = useState(bulkOrigin);
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setOrigin(bulkOrigin);
  }

  // 알림 카드가 선택 창을 가리지 않게 한다
  useEffect(() => {
    if (!open) return undefined;
    return blockNotices();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    if (data) return;

    (async () => {
      const isEmotList = window.location.pathname.includes('/e/');
      if (isEmotList) {
        const bundleId = window.location.pathname.replace('/e/', '');
        try {
          const response = await fetch(`/api/emoticon/${bundleId}`);
          if (!response.ok) throw Error(response.statusText);

          const emotJson = await response.json();
          const emotData = mapDownloadInfo(emotJson, 'emoticon');
          setData(emotData);
          setSelection(allKeys(emotData));
          return;
        } catch (_) {
          console.warn('[ImageDownloader] 아카콘 번들 데이터 획득 실패');
        }
      }
      const query = isEmotList
        ? ARTICLE_EMOTICON
        : `${ARTICLE_IMAGES}, ${ARTICLE_GIFS}`;
      const imageList = [...document.querySelectorAll(query)];
      const imageData = mapDownloadInfo(imageList, 'image');
      setData(imageData);

      setSelection(allKeys(imageData));
    })();
  }, [open, data]);

  const handleToggle = useCallback((key) => {
    setSelection((prev) => {
      const next = new Set(prev);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }, []);

  const handleDownload = useCallback(() => {
    if (selection.size === 0) return;

    // 게시물 순서대로 받는다.
    const list = data.filter((_, index) => selection.has(String(index)));
    setSelection(new Set());
    onConfirm({ list, origin });
    markUsed(info.id, 'bulk');

    if (origin !== bulkOrigin) {
      dispatch($set({ key: 'bulkOrigin', value: origin }));
    }
    dispatch(setOpen(false));
  }, [selection, data, origin, bulkOrigin, onConfirm, dispatch]);

  const handleClose = useCallback(() => {
    dispatch(setOpen(false));
  }, [dispatch]);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key !== 'Enter' || e.repeat) return;
      // 버튼에 포커스가 있으면 그 버튼만 동작한다.
      if (e.target.closest('button')) return;

      handleDownload();
    },
    [handleDownload],
  );

  if (!data) {
    return (
      <Dialog open={open} onClose={handleClose}>
        <DialogContent sx={{ textAlign: 'center' }}>
          <DialogContentText>
            게시물 내 이미지 목록을 확인 중입니다...
          </DialogContentText>
          <CircularProgress />
        </DialogContent>
      </Dialog>
    );
  }

  const count = selection.size;

  return (
    <Dialog
      fullScreen={mobile}
      fullWidth
      maxWidth={false}
      aria-labelledby={titleId}
      slotProps={{
        paper: {
          sx: {
            overflow: 'hidden',
            ...(!mobile && {
              m: 3,
              width: 'calc(100% - 48px)',
              maxWidth: 1200,
              height: 'calc(100% - 48px)',
              maxHeight: 820,
            }),
          },
        },
      }}
      open={open}
      onClose={handleClose}
      onKeyDown={handleKeyDown}
    >
      <Toolbar sx={{ flexShrink: 0, gap: 1 }}>
        <RefresherIcon width={26} height={26} style={{ flex: 'none' }} />
        <Typography
          id={titleId}
          variant="h6"
          component="h2"
          sx={{ mr: 'auto' }}
        >
          리프레셔 이미지 다운로더
        </Typography>
        <IconButton aria-label="닫기" onClick={handleClose}>
          <CloseIcon />
        </IconButton>
      </Toolbar>
      <Divider />
      <Box
        sx={{
          position: 'relative',
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <ImageGrid
          mobile={mobile}
          columnWidth={mobile ? 100 : 160}
          selection={selection}
          onSelectionChange={setSelection}
        >
          {data.map(({ thumb }, index) => (
            <SelectorCard
              key={`${thumb}_${index}`}
              index={index}
              src={thumb}
              selected={selection.has(String(index))}
              onToggle={handleToggle}
            />
          ))}
        </ImageGrid>
        <SelectionBar
          mobile={mobile}
          label={`${count}/${data.length}${mobile ? '' : ' 선택'}`}
          showLabel
        >
          <Box
            component="label"
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '2px',
              minWidth: 48,
              m: 0,
              cursor: 'pointer',
            }}
          >
            <Switch
              size="small"
              checked={origin}
              onChange={(e) => setOrigin(e.target.checked)}
            />
            <Box component="span" sx={{ fontSize: 11, lineHeight: '14px' }}>
              원본
            </Box>
          </Box>
          <SelectAllButton
            clear={count === data.length}
            clearLabel="선택 해제"
            onSelectAll={() => setSelection(allKeys(data))}
            onClear={() => setSelection(new Set())}
          />
          {mobile ? (
            <>
              <Divider
                orientation="vertical"
                flexItem
                sx={{
                  m: 0.5,
                  '@media (max-width: 359.95px)': { mx: '2px' },
                }}
              />
              <ActionButton
                label="다운로드"
                icon={<FileDownloadIcon />}
                disabled={count === 0}
                onClick={handleDownload}
              />
            </>
          ) : (
            <Button
              variant="contained"
              disabled={count === 0}
              onClick={handleDownload}
              sx={{
                ml: 0.5,
                px: 2.5,
                borderRadius: '20px',
                whiteSpace: 'nowrap',
              }}
            >
              다운로드
            </Button>
          )}
        </SelectionBar>
      </Box>
    </Dialog>
  );
}

ImageSelector.propTypes = {
  open: PropTypes.bool,
  onConfirm: PropTypes.func,
};

export default ImageSelector;

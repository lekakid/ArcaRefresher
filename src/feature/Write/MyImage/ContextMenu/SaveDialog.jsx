import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useDispatch, useSelector, useStore } from 'react-redux';
import PropTypes from 'prop-types';
import {
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloseIcon from '@mui/icons-material/Close';
import ImageIcon from '@mui/icons-material/Image';

import { useContent } from 'core/ContentCollector';

import {
  isCurrentChannelSlug,
  useRefreshChannelFolderNames,
} from '../channelFolder';
import { FolderAvatar, useFolderLabel } from '../components/FolderLabel';
import info from '../info';
import {
  $addFolder,
  $addImage,
  $removeImage,
  $setChannelFolder,
  $setMemo,
  $setSource,
  setGalleryOpen,
} from '../slice';
import sortFolders from '../sortFolders';
import { createFromSrc, findArticle } from '../thumbnail';
import NewFolderForm from './NewFolderForm';

// 저장할 때 자동으로 넣은 게시물 주소는 직접 쓴 메모로 보지 않는다.
function isAutoMemo({ memo, source }, articleUrl) {
  const text = memo?.trim();
  return (
    !text ||
    text === source ||
    text === articleUrl ||
    /^https:\/\/arca\.live\/b\/\S+$/.test(text)
  );
}

// 폴더 순서대로 정렬한 저장 항목
function findSaved({ imgList, folderOrder }, url) {
  return sortFolders(imgList, folderOrder).flatMap((folder) =>
    imgList[folder].filter((item) => item.url === url),
  );
}

function findWrittenMemo(items, articleUrl) {
  return items.find((item) => !isAutoMemo(item, articleUrl))?.memo.trim() ?? '';
}

function Preview({ src }) {
  const [failed, setFailed] = useState(false);
  const isVideo = src.includes('.mp4');

  return (
    <Box
      sx={{
        width: 96,
        height: 96,
        flexShrink: 0,
        display: 'grid',
        placeItems: 'center',
        overflow: 'hidden',
        borderRadius: 1,
        backgroundColor: 'action.hover',
        color: 'text.secondary',
      }}
    >
      {failed ? (
        <ImageIcon />
      ) : (
        <Box
          component={isVideo ? 'video' : 'img'}
          src={src}
          {...(isVideo
            ? { muted: true, loop: true, autoPlay: true, playsInline: true }
            : { alt: '' })}
          onError={() => setFailed(true)}
          sx={{ width: 96, height: 96, objectFit: 'contain' }}
        />
      )}
    </Box>
  );
}

Preview.propTypes = {
  src: PropTypes.string.isRequired,
};

function FolderRow({ folder, checked, count, onToggle, inputRef }) {
  const getLabel = useFolderLabel();
  const nameId = useId();
  const { name, title } = getLabel(folder);

  return (
    <Box
      component="label"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        minHeight: 44,
        m: 0,
        pl: 3,
        pr: 2,
        cursor: 'pointer',
        '&:hover': { backgroundColor: 'action.hover' },
      }}
    >
      <FolderAvatar folder={folder} />
      <Typography id={nameId} title={title} noWrap sx={{ flex: 1 }}>
        {name}
      </Typography>
      {isCurrentChannelSlug(folder) && (
        <Chip
          size="small"
          variant="outlined"
          color="secondary"
          label="현재 채널"
        />
      )}
      <Typography variant="body2" color="text.secondary">
        {count}
      </Typography>
      <Checkbox
        size="small"
        checked={checked}
        onChange={(e) => onToggle(folder, e.target.checked)}
        slotProps={{ input: { ref: inputRef, 'aria-labelledby': nameId } }}
      />
    </Box>
  );
}

FolderRow.propTypes = {
  folder: PropTypes.string.isRequired,
  checked: PropTypes.bool.isRequired,
  count: PropTypes.number.isRequired,
  onToggle: PropTypes.func.isRequired,
  inputRef: PropTypes.func,
};

function SaveContent({ url, src, titleId, onClose }) {
  const dispatch = useDispatch();
  const store = useStore();
  const { channel, article } = useContent();
  const storage = useSelector((state) => state[info.id].storage);
  const { imgList, folderOrder } = storage;

  // 사용자가 메모를 바꾸기 전에는 null. 언마운트할 때도 읽도록 ref에도 둔다.
  const [draft, setDraft] = useState(null);
  const draftRef = useRef(null);
  const [creating, setCreating] = useState(false);
  const [restoreFocus, setRestoreFocus] = useState(false);
  const [createdFolder, setCreatedFolder] = useState(null);

  const changeDraft = useCallback((value) => {
    draftRef.current = value;
    setDraft(value);
  }, []);

  const getSaved = useCallback(
    () => findSaved(store.getState()[info.id].storage, url),
    [store, url],
  );

  // 저장된 자짤이면 바꾼 메모를 저장한다. 저장 전이면 폴더를 고를 때 쓴다.
  const commitMemo = useCallback(() => {
    if (draftRef.current === null) return;
    const items = getSaved();
    if (items.length === 0) return;

    const memo = draftRef.current.trim();
    changeDraft(null);
    if (memo === findWrittenMemo(items, article?.url)) return;

    // 출처가 없는 옛 항목은 메모의 주소가 출처라서 덮기 전에 옮겨 둔다.
    const path = items.map(findArticle).find(Boolean);
    const source = path ? `https://arca.live${path}` : article?.url;
    if (source) dispatch($setSource({ url, source }));
    dispatch($setMemo({ url, memo: memo || (article?.url ?? '') }));
  }, [article, changeDraft, dispatch, getSaved, url]);

  // blur 없이 창이 닫히는 경우에도 저장
  useEffect(() => commitMemo, [commitMemo]);

  const saveTo = (folder) => {
    commitMemo();
    const memo = (
      draftRef.current ?? findWrittenMemo(getSaved(), article?.url)
    ).trim();
    const image = {
      url,
      memo: memo || (article?.url ?? ''),
      ...(article && { source: article.url }),
    };
    dispatch($addImage({ folder, image }));
    changeDraft(null);
    // 지금 화면의 서명된 주소로 미리보기를 만들어 둔다.
    createFromSrc(url, src);
  };

  const handleToggle = (folder, checked) => {
    if (checked) {
      saveTo(folder);
      return;
    }
    commitMemo();
    const items = getSaved();
    // 마지막 폴더에서 빼도 다시 체크할 수 있게 메모는 입력칸에 남김
    if (items.length === 1) {
      changeDraft(findWrittenMemo(items, article?.url) || draftRef.current);
    }
    dispatch($removeImage({ folder, image: { url } }));
  };

  const handleMemoKeyDown = (e) => {
    if (e.key !== 'Enter' && e.key !== 'Escape') return;
    // 한글 조합 중의 Enter, Esc는 무시. 다이얼로그에도 전달하지 않는다.
    if (e.nativeEvent.isComposing) {
      e.stopPropagation();
      return;
    }
    if (e.key === 'Enter') commitMemo();
  };

  const handleCreate = (name) => {
    dispatch($addFolder(name));
    if (isCurrentChannelSlug(name))
      dispatch($setChannelFolder({ folder: name, enabled: true }));
    saveTo(name);
    setCreating(false);
    setRestoreFocus(false);
    setCreatedFolder(name);
  };

  const handleCancelCreate = () => {
    setCreating(false);
    setRestoreFocus(true);
  };

  const focusCreated = useCallback((element) => {
    if (!element) return;
    element.focus();
    element.scrollIntoView({ block: 'nearest' });
  }, []);

  const handleGallery = () => {
    commitMemo();
    onClose();
    dispatch(setGalleryOpen(true));
  };

  const handleDone = () => {
    commitMemo();
    onClose();
  };

  const savedItems = findSaved(storage, url);
  // 현재 채널 폴더를 맨 앞에 보여줌. 저장된 순서는 그대로 둔다.
  const folders = sortFolders(imgList, folderOrder).sort(
    (a, b) => isCurrentChannelSlug(b) - isCurrentChannelSlug(a),
  );

  return (
    <>
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          pr: 1.5,
        }}
      >
        <span id={titleId}>자짤 저장</span>
        <IconButton aria-label="닫기" onClick={handleDone}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', p: 0 }}>
        <Box sx={{ display: 'flex', gap: 2, px: 3, pb: 2, flexShrink: 0 }}>
          <Preview src={src} />
          <Box
            sx={{
              flex: 1,
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 1,
            }}
          >
            <TextField
              fullWidth
              placeholder="메모 추가"
              value={draft ?? findWrittenMemo(savedItems, article?.url)}
              onChange={(e) => changeDraft(e.target.value)}
              onKeyDown={handleMemoKeyDown}
              onBlur={commitMemo}
              slotProps={{ htmlInput: { 'aria-label': '메모' } }}
            />
            {savedItems.length > 0 ? (
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.75,
                  color: 'secondary.main',
                }}
              >
                <CheckCircleIcon fontSize="small" />
                <Typography variant="body2">
                  폴더 {savedItems.length}개에 저장됨
                </Typography>
              </Box>
            ) : (
              <Typography variant="body2" color="text.secondary">
                아직 저장하지 않은 이미지
              </Typography>
            )}
          </Box>
        </Box>
        <Box
          sx={{
            // 화면이 낮으면 목록이 먼저 줄어듦
            flex: '0 1 auto',
            minHeight: 44,
            maxHeight: 228,
            overflowY: 'auto',
            py: 0.5,
            borderTop: 1,
            borderColor: 'divider',
          }}
        >
          {folders.map((folder) => (
            <FolderRow
              key={folder}
              folder={folder}
              checked={imgList[folder].some((item) => item.url === url)}
              count={imgList[folder].length}
              onToggle={handleToggle}
              inputRef={folder === createdFolder ? focusCreated : undefined}
            />
          ))}
        </Box>
        <Box
          sx={{
            flexShrink: 0,
            py: 0.5,
            borderTop: 1,
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          {creating ? (
            <NewFolderForm
              slug={
                channel.id && isCurrentChannelSlug(channel.id)
                  ? channel.id
                  : null
              }
              channelName={channel.name}
              onSubmit={handleCreate}
              onCancel={handleCancelCreate}
            />
          ) : (
            <ListItemButton
              autoFocus={restoreFocus}
              onClick={() => setCreating(true)}
              sx={{ px: 3 }}
            >
              <ListItemIcon sx={{ minWidth: 36 }}>
                <AddIcon />
              </ListItemIcon>
              <ListItemText primary="새 폴더 만들기" />
            </ListItemButton>
          )}
        </Box>
      </DialogContent>
      <DialogActions sx={{ justifyContent: 'space-between', px: 2 }}>
        <Button variant="text" onClick={handleGallery}>
          갤러리 열기
        </Button>
        <Button variant="contained" onClick={handleDone}>
          완료
        </Button>
      </DialogActions>
    </>
  );
}

SaveContent.propTypes = {
  url: PropTypes.string.isRequired,
  src: PropTypes.string.isRequired,
  titleId: PropTypes.string.isRequired,
  onClose: PropTypes.func.isRequired,
};

function SaveDialog({ open, session, url, src, onClose }) {
  const titleId = useId();
  useRefreshChannelFolderNames(open);

  return (
    <Dialog
      fullWidth
      maxWidth="xs"
      open={open}
      onClose={onClose}
      aria-labelledby={titleId}
      // 우클릭 메뉴의 글자 이동과 단축키로 전달하지 않음
      onKeyDown={(e) => e.stopPropagation()}
    >
      <SaveContent
        key={session}
        url={url}
        src={src}
        titleId={titleId}
        onClose={onClose}
      />
    </Dialog>
  );
}

SaveDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  session: PropTypes.number.isRequired,
  url: PropTypes.string.isRequired,
  src: PropTypes.string.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default SaveDialog;

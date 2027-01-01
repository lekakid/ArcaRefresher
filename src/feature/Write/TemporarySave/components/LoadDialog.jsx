import { useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector, useStore } from 'react-redux';
import {
  Box,
  Dialog,
  DialogTitle,
  IconButton,
  useMediaQuery,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CloseIcon from '@mui/icons-material/Close';

import ConfirmDialog from 'components/ConfirmDialog';
import useAsk from 'components/useAsk';
import { useSnackbarAlert } from 'core/SnackbarAlert';
import { markUsed } from 'store/usage';

import { getArticleContent } from '../content';
import { pruneImages, showImages } from '../imageCache';
import info from '../info';
import { $removeArticles, $set, setCurrentSlot } from '../slice';
import { getSavedAt } from '../time';

import ArticleList from './ArticleList';
import ArticlePreview from './ArticlePreview';

// 사이트의 입력칸은 React가 관리하지 않으므로 값을 직접 넣는다.
function setInputValue(input, value) {
  input.value = value;
}

function LoadContent({ editor, savedRef, onClose }) {
  const dispatch = useDispatch();
  const store = useStore();
  const setSnack = useSnackbarAlert();
  const [confirm, confirmDialog] = useAsk(ConfirmDialog);
  const { tempArticleList, importTitle } = useSelector(
    (state) => state[info.id].storage,
  );
  const { currentSlot } = useSelector((state) => state[info.id]);

  const [openSlot, setOpenSlot] = useState(null);
  const [query, setQuery] = useState('');
  const [selecting, setSelecting] = useState(false);
  const [selection, setSelection] = useState(() => new Set());
  const scrollRef = useRef(0);

  // 마지막 저장이 최근인 순
  const rows = useMemo(
    () =>
      Object.entries(tempArticleList)
        .map(([slot, article]) => ({
          slot,
          title: article.title,
          savedAt: getSavedAt(slot, article),
          article,
          ...getArticleContent(article),
        }))
        .sort((a, b) => b.savedAt - a.savedAt),
    [tempArticleList],
  );
  const visibleRows = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return rows;
    return rows.filter(({ title, text }) =>
      `${title}\n${text}`.toLowerCase().includes(keyword),
    );
  }, [rows, query]);

  // 검색으로 가려진 선택은 세지도 지우지도 않는다.
  const selected = visibleRows
    .map(({ slot }) => slot)
    .filter((slot) => selection.has(slot));
  const selectMode = selecting && rows.length > 0;
  // 다른 탭에서 지운 글을 보고 있었으면 목록으로 돌아간다.
  const opened = rows.find(({ slot }) => slot === openSlot);
  if (openSlot !== null && !opened) setOpenSlot(null);

  const getList = () => store.getState()[info.id].storage.tempArticleList;

  useEffect(() => {
    pruneImages(() => store.getState()[info.id].storage.tempArticleList);
  }, [store]);

  const remove = async (slots) => {
    const ok = await confirm({
      title: '임시 저장 삭제',
      content: `임시 저장한 글 ${slots.length}개를 삭제합니다. 되돌릴 수 없습니다.`,
      buttonList: [
        { label: '취소', value: false, key: 'Escape' },
        { label: '삭제', value: true, variant: 'contained' },
      ],
    });
    if (!ok) return;

    dispatch($removeArticles({ slots }));
    setSelection(new Set());
    setSelecting(false);
    setOpenSlot(null);
    pruneImages(getList);
  };

  const load = (row, copy) => {
    const { content, title } = row.article;

    editor.content.html.set(content);
    editor.content.events.trigger('contentChanged');
    markUsed(info.id, 'load');
    if (importTitle) setInputValue(editor.title, title);
    // 불러온 직후의 내용은 저장된 것으로 본다.
    savedRef.current = {
      title: editor.title.value,
      content: editor.content.html.get(true),
    };

    dispatch(setCurrentSlot(copy ? null : row.slot));
    onClose();

    showImages(editor.content, row.media).then((broken) => {
      if (!broken) return;
      setSnack({
        type: 'info',
        msg: `이미지 ${broken}개가 깨져 보일 수 있습니다. 등록하면 정상으로 표시됩니다.`,
        time: 6000,
      });
    });
  };

  const toggleSelecting = () => {
    setSelecting(!selectMode);
    setSelection(new Set());
  };

  const toggle = (slot) => {
    const next = new Set(selection);
    if (!next.delete(slot)) next.add(slot);
    setSelection(next);
  };

  const toggleAll = (checked) => {
    const next = new Set(selection);
    visibleRows.forEach(({ slot }) => {
      if (checked) next.add(slot);
      else next.delete(slot);
    });
    setSelection(next);
  };

  return (
    <>
      <DialogTitle
        component="div"
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          px: 2,
          py: 1.5,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        {opened && (
          <IconButton
            size="small"
            aria-label="목록으로"
            onClick={() => setOpenSlot(null)}
          >
            <ArrowBackIcon />
          </IconButton>
        )}
        <Box component="h2" sx={{ flex: 1, m: 0, font: 'inherit' }}>
          {selectMode ? `${selected.length}개 선택` : '임시 저장한 글'}
        </Box>
        <IconButton size="small" aria-label="닫기" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      {opened ? (
        <ArticlePreview
          key={opened.slot}
          row={opened}
          importTitle={importTitle}
          onImportTitle={(value) =>
            dispatch($set({ key: 'importTitle', value }))
          }
          onRemove={() => remove([opened.slot])}
          onLoad={(copy) => load(opened, copy)}
        />
      ) : (
        <ArticleList
          rows={visibleRows}
          total={rows.length}
          currentSlot={currentSlot === null ? null : String(currentSlot)}
          query={query}
          onQuery={setQuery}
          selecting={selectMode}
          selected={selected}
          onToggleSelecting={toggleSelecting}
          onToggle={toggle}
          onToggleAll={toggleAll}
          onRemove={() => remove(selected)}
          onOpen={setOpenSlot}
          scrollRef={scrollRef}
        />
      )}
      {confirmDialog}
    </>
  );
}

LoadContent.propTypes = {
  editor: PropTypes.object.isRequired,
  savedRef: PropTypes.object.isRequired,
  onClose: PropTypes.func.isRequired,
};

function LoadDialog({ editor, savedRef, open, onClose }) {
  const mobile = useMediaQuery((theme) => theme.breakpoints.down('md'));

  // 내용은 창이 열렸을 때만 만든다.
  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullScreen={mobile}
      maxWidth={false}
      slotProps={{
        paper: {
          sx: mobile
            ? undefined
            : { width: 680, height: 620, maxHeight: 'calc(100% - 64px)' },
        },
      }}
    >
      <LoadContent editor={editor} savedRef={savedRef} onClose={onClose} />
    </Dialog>
  );
}

LoadDialog.propTypes = {
  editor: PropTypes.object.isRequired,
  savedRef: PropTypes.object.isRequired,
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default LoadDialog;

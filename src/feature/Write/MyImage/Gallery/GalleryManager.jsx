import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector, useStore } from 'react-redux';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';

import { useContent } from 'core/ContentCollector';
import {
  isCurrentChannelSlug,
  useRefreshChannelFolderNames,
} from '../channelFolder';
import { useFolderLabel } from '../FolderLabel';
import info from '../info';
import {
  $addFolder,
  $removeFolder,
  $renameFolder,
  $setChannelFolder,
  $setFolderData,
  $setFolderOrder,
} from '../slice';
import sortFolders from '../sortFolders';
import { pruneThumbnails } from '../thumbnail';
import FolderDrawer from './FolderDrawer';
import GalleryCard from './GalleryCard';
import GalleryHeader from './GalleryHeader';
import SelectionBar from './SelectionBar';
import useDragSelect from './useDragSelect';

// 삭제 확인창. Enter는 포커스된 버튼만 누르며, 처음 포커스는 '아니오'에 둔다.
function RemoveConfirm({ open, title, message, onYes, onNo }) {
  return (
    <Dialog open={open} onClose={onNo}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>{message}</DialogContent>
      <DialogActions>
        <Button onClick={onYes}>예</Button>
        <Button autoFocus variant="contained" onClick={onNo}>
          아니오
        </Button>
      </DialogActions>
    </Dialog>
  );
}

RemoveConfirm.propTypes = {
  open: PropTypes.bool.isRequired,
  title: PropTypes.string,
  message: PropTypes.string,
  onYes: PropTypes.func.isRequired,
  onNo: PropTypes.func.isRequired,
};

// 주소가 같으면 뒤의 항목을 남김
function uniqueByUrl(list) {
  return [...new Map(list.map((item) => [item.url, item])).values()];
}

// 이미지 위의 버튼이 이미지 색에 묻히지 않게 하는 배경
const overlay = (opacity) => ({
  backgroundColor: (theme) => alpha(theme.palette.background.paper, opacity),
});

// 이미지 위의 버튼을 보이는 조건은 카드가 다시 렌더링되지 않도록 목록에서 정한다.
function gridSx(mobile) {
  const visible = { opacity: 1 };
  const gap = mobile ? 1.5 : 1.75;

  return {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    overflowY: 'auto',
    display: 'grid',
    gridTemplateColumns: `repeat(auto-fill, minmax(${mobile ? 140 : 160}px, 1fr))`,
    gridAutoRows: 'max-content',
    alignContent: 'start',
    gap,
    p: mobile ? 1.5 : 2,
    // 떠 있는 막대에 마지막 줄이 가려지지 않게 함
    pb: 'calc(104px + env(safe-area-inset-bottom))',
    scrollPaddingBottom: 104,
    userSelect: 'none',
    WebkitTouchCallout: 'none',
    '& .gallery-check': {
      ...overlay(0.7),
      opacity: mobile ? 1 : 0,
    },
    '& .gallery-check:hover': overlay(0.9),
    '& .gallery-cap': {
      opacity: mobile ? 1 : 0,
      transition: 'opacity .15s',
    },
    [[
      '& .gallery-pic:hover .gallery-check',
      '& .gallery-check.Mui-focusVisible',
      '& .gallery-check.Mui-checked',
      '&[data-selecting] .gallery-check',
      '& .gallery-pic:hover .gallery-cap',
      '& .gallery-pic:focus-within .gallery-cap',
    ].join()]: visible,
    '@media (hover: none)': {
      '& .gallery-check, & .gallery-cap': visible,
    },
  };
}

function GalleryManager({ mobile, container, onClose }) {
  const dispatch = useDispatch();
  const store = useStore();
  const { imgList: gallery, folderOrder } = useSelector(
    (state) => state[info.id].storage,
  );
  const { channel: channelInfo } = useContent();

  const [fromFolder, setFromFolder] = useState('_shared_');
  // 닫히는 동안에도 모드가 유지되도록 open과 내용을 함께 보관
  const [drawer, setDrawer] = useState({ open: false, picking: null });
  // null | { type: 'new' } | { type: 'rename', folder }
  const [editing, setEditing] = useState(null);
  const [selection, setSelection] = useState(() => new Set());
  // 닫히는 동안에도 문구가 유지되도록 open과 내용을 함께 보관
  const [confirm, setConfirm] = useState({ open: false });
  const [grid, setGrid] = useState(null);
  const titleRef = useRef(null);

  useDragSelect(grid, selection, setSelection);
  // 이 컴포넌트는 갤러리가 열려 있을 때만 마운트된다.
  useRefreshChannelFolderNames(true);
  const getLabel = useFolderLabel();

  // 입력이나 확인이 끝난 시점의 최신 목록
  const getImgList = useCallback(
    () => store.getState()[info.id].storage.imgList,
    [store],
  );

  // 어느 폴더에도 없는 미리보기 캐시 정리
  useEffect(() => {
    pruneThumbnails(getImgList);
  }, [getImgList]);

  const folderList = useMemo(
    () => sortFolders(gallery, folderOrder),
    [gallery, folderOrder],
  );
  const rows = gallery[fromFolder] ?? [];
  // 다른 탭에서 지워진 자짤은 개수에서 제외
  const selectedCount = rows.filter(({ url }) => selection.has(url)).length;

  const closeConfirm = useCallback(() => {
    setConfirm((prev) => ({ ...prev, open: false }));
  }, []);

  const closeDrawer = () => {
    setDrawer((prev) => ({ ...prev, open: false }));
    setEditing(null);
  };

  const openDrawer = (picking) => {
    setDrawer({ open: true, picking, source: fromFolder });
  };

  // 보고 있던 폴더가 다른 탭에서 삭제되면 공용 폴더로 전환
  const isRemoved = (folder) =>
    folder !== '_shared_' && !Object.hasOwn(gallery, folder);
  if (confirm.open && isRemoved(confirm.folder)) closeConfirm();
  // 수정 중인 폴더가 다른 탭에서 삭제되거나 이름이 바뀌면 입력을 끝냄
  if (editing?.type === 'rename' && isRemoved(editing.folder)) setEditing(null);
  if (isRemoved(fromFolder)) {
    setFromFolder('_shared_');
    setSelection(new Set());
    if (drawer.picking) closeDrawer();
  }

  const handleSelectAll = useCallback(() => {
    setSelection(new Set(getImgList()[fromFolder].map(({ url }) => url)));
  }, [getImgList, fromFolder]);

  const handleToggle = useCallback((url) => {
    setSelection((prev) => {
      const next = new Set(prev);
      if (!next.delete(url)) next.add(url);
      return next;
    });
  }, []);

  const transfer = (target, remove) => {
    const imgList = getImgList();
    // 다른 탭에서 지운 폴더면 무시
    if (target === fromFolder || !Object.hasOwn(imgList, target)) return;
    // 선택한 뒤에 채워진 출처를 잃지 않도록 현재 항목을 옮김
    const items = imgList[fromFolder].filter(({ url }) => selection.has(url));

    dispatch(
      $setFolderData({
        folder: target,
        list: uniqueByUrl([...imgList[target], ...items]),
      }),
    );
    if (remove) {
      dispatch(
        $setFolderData({
          folder: fromFolder,
          list: imgList[fromFolder].filter(({ url }) => !selection.has(url)),
        }),
      );
    }
    setSelection(new Set());
    setFromFolder(target);
  };

  const handlePickFolder = (folder) => {
    // 닫히는 중에 누른 것은 무시
    if (!drawer.open) return;
    if (drawer.picking) {
      transfer(folder, drawer.picking === 'move');
    } else if (folder !== fromFolder) {
      // 보고 있는 폴더를 다시 누르면 선택을 유지
      setFromFolder(folder);
      setSelection(new Set());
    }
    closeDrawer();
  };

  const handleSubmitName = (name) => {
    setEditing(null);

    if (editing.type === 'new') {
      dispatch($addFolder(name));
      if (isCurrentChannelSlug(name))
        dispatch($setChannelFolder({ folder: name, enabled: true }));
      handlePickFolder(name);
      return;
    }

    const { folder } = editing;
    if (name === folder) return;
    dispatch($renameFolder({ folder, name }));
    // 보던 폴더는 새 이름으로 계속 보고 선택도 유지
    setFromFolder((prev) => (prev === folder ? name : prev));
  };

  const handleReorder = (names) => {
    dispatch($setFolderOrder(['_shared_', ...names]));
  };

  const handleRemoveFolder = (folder) => {
    const list = getImgList()[folder];
    if (!list) return;
    setConfirm({
      open: true,
      type: 'folder',
      folder,
      title: '폴더 삭제',
      message: `'${getLabel(folder).title}' 폴더와 자짤 ${list.length}개를 삭제합니까?`,
    });
  };

  const handleConfirmYes = () => {
    closeConfirm();
    const { type, folder } = confirm;
    const list = getImgList()[folder];
    // 그 사이에 다른 탭에서 삭제한 폴더면 무시
    if (!list) return;

    if (type === 'folder') {
      dispatch($removeFolder(folder));
      return;
    }
    dispatch(
      $setFolderData({
        folder,
        list: list.filter(({ url }) => !selection.has(url)),
      }),
    );
    setSelection(new Set());
  };

  // 카드가 목록 변경마다 다시 렌더링되지 않도록 목록은 저장할 때 읽음
  const handleSaveMemo = useCallback(
    (url, prevMemo, memo) => {
      if (memo === prevMemo) return;
      const list = getImgList()[fromFolder];
      const target = list?.find((item) => item.url === url);
      // 지워졌거나 다른 탭에서 메모를 바꾼 항목은 그대로 둠
      if (!target || (target.memo ?? '') !== prevMemo) return;

      dispatch(
        $setFolderData({
          folder: fromFolder,
          list: list.map((item) =>
            item === target ? { ...item, memo } : item,
          ),
        }),
      );
    },
    [dispatch, getImgList, fromFolder],
  );

  return (
    <>
      <GalleryHeader
        ref={titleRef}
        folder={fromFolder}
        onOpenFolders={() => openDrawer(null)}
        onClose={onClose}
      />
      <Box
        sx={{
          position: 'relative',
          flex: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {rows.length === 0 ? (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ flex: 1, p: 5, textAlign: 'center' }}
          >
            저장된 자짤이 없습니다.
          </Typography>
        ) : (
          <>
            <Box
              // 폴더를 바꾸면 스크롤을 처음으로 되돌림
              key={fromFolder}
              ref={setGrid}
              data-gallery-grid
              data-selecting={selectedCount > 0 || undefined}
              sx={gridSx(mobile)}
            >
              {rows.map((row) => (
                <GalleryCard
                  key={`${fromFolder}:${row.url}`}
                  item={row}
                  selected={selection.has(row.url)}
                  onToggle={handleToggle}
                  onSave={handleSaveMemo}
                />
              ))}
            </Box>
            <SelectionBar
              mobile={mobile}
              count={selectedCount}
              onMove={() => openDrawer('move')}
              onCopy={() => openDrawer('copy')}
              onRemove={() =>
                setConfirm({
                  open: true,
                  type: 'images',
                  folder: fromFolder,
                  title: '자짤 삭제',
                  message: `선택한 자짤 ${selectedCount}개를 삭제합니까?`,
                })
              }
              onSelectAll={handleSelectAll}
              onClear={() => setSelection(new Set())}
            />
          </>
        )}
      </Box>
      <FolderDrawer
        container={container}
        open={drawer.open}
        picking={drawer.picking}
        source={drawer.source}
        folders={folderList}
        gallery={gallery}
        currentFolder={
          Object.hasOwn(gallery, fromFolder) ? fromFolder : '_shared_'
        }
        editing={editing}
        newName={channelInfo?.id ?? ''}
        onClose={closeDrawer}
        onExited={() => titleRef.current?.focus()}
        onSelect={handlePickFolder}
        onStartCreate={() => setEditing({ type: 'new' })}
        onStartRename={(folder) => {
          // 메뉴가 닫히는 동안 다른 탭에서 지운 폴더면 무시
          if (getImgList()[folder]) setEditing({ type: 'rename', folder });
        }}
        onSubmit={handleSubmitName}
        onCancel={() => setEditing(null)}
        onRemove={handleRemoveFolder}
        onReorder={handleReorder}
        onSetChannelFolder={(folder, enabled) =>
          dispatch($setChannelFolder({ folder, enabled }))
        }
      />
      <RemoveConfirm
        open={confirm.open}
        title={confirm.title}
        message={confirm.message}
        onYes={handleConfirmYes}
        onNo={closeConfirm}
      />
    </>
  );
}

GalleryManager.propTypes = {
  mobile: PropTypes.bool.isRequired,
  container: PropTypes.instanceOf(Element),
  onClose: PropTypes.func.isRequired,
};

export default GalleryManager;

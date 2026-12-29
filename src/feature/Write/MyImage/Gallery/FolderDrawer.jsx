import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useSelector } from 'react-redux';
import {
  Box,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CheckBoxIcon from '@mui/icons-material/CheckBox';
import CheckBoxOutlineBlankIcon from '@mui/icons-material/CheckBoxOutlineBlank';
import DeleteIcon from '@mui/icons-material/Delete';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import EditIcon from '@mui/icons-material/Edit';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import MoreVertIcon from '@mui/icons-material/MoreVert';

import { FolderAvatar, useFolderLabel } from '../FolderLabel';
import info from '../info';
import FolderNameInput from './FolderNameInput';
import useFolderSort from './useFolderSort';

const SHARED = '_shared_';
// '새 폴더' 버튼의 포커스 표시. 폴더 이름에는 쓸 수 없는 문자를 사용
const NEW_BUTTON = '*';

const PICKING_TEXT = {
  move: '이동할 폴더를 선택하세요',
  copy: '복사할 폴더를 선택하세요',
};

// 손잡이 자리를 비우고, 개수가 메뉴 버튼과 겹치지 않게 함
const rowSx = { '& > .MuiListItemButton-root': { pl: '36px', pr: 8 } };

const listSx = {
  position: 'relative',
  flex: 1,
  minHeight: 0,
  overflowY: 'auto',
  '&[data-sorting] *': { cursor: 'grabbing !important' },
  '&[data-sorting]': { userSelect: 'none' },
  '&[data-sorting] [data-folder]': {
    transition: 'transform .2s cubic-bezier(.2,0,0,1)',
  },
  '& [data-folder][data-dragging]': {
    zIndex: 2,
    bgcolor: 'background.paper',
    boxShadow: '0 2px 8px #0006',
    transition: 'none',
  },
  '@media (prefers-reduced-motion: reduce)': {
    '&[data-sorting] [data-folder]': { transition: 'none' },
  },
};

/**
 * 폴더 선택, 만들기, 이름 수정, 삭제, 순서 변경을 하는 사이드 메뉴.
 * picking이면 이동/복사할 폴더를 고르는 용도로만 쓴다.
 */
function FolderDrawer({
  container,
  open,
  picking,
  source,
  folders,
  gallery,
  currentFolder,
  editing,
  newName,
  onClose,
  onExited,
  onSelect,
  onStartCreate,
  onStartRename,
  onSubmit,
  onCancel,
  onRemove,
  onReorder,
  onSetChannelFolder,
}) {
  const getLabel = useFolderLabel();
  const { channelFolders } = useSelector((state) => state[info.id].storage);
  const rootRef = useRef(null);
  const listRef = useRef(null);
  // 입력이 끝난 뒤 포커스를 받을 버튼
  const focusTarget = useRef(null);
  // 메뉴가 닫힌 뒤에 실행할 동작
  const menuAction = useRef(null);
  const [menu, setMenu] = useState({ open: false });
  const channelChecked = channelFolders.includes(menu.folder);

  const movable = folders.filter((folder) => folder !== SHARED);
  const sort = useFolderSort({
    listRef,
    names: movable,
    open,
    editing: Boolean(editing),
    onCancelEdit: onCancel,
    onReorder,
  });

  // 다른 탭에서 지운 폴더의 메뉴는 닫음
  if (menu.open && !folders.includes(menu.folder)) {
    setMenu({ ...menu, open: false });
  }

  useEffect(() => {
    if (editing || focusTarget.current === null) return;
    const target = focusTarget.current;
    focusTarget.current = null;
    const buttons = [...rootRef.current.querySelectorAll('[data-focus]')];
    (
      buttons.find((button) => button.dataset.focus === target) ??
      buttons.find((button) => button.dataset.focus === NEW_BUTTON)
    )?.focus();
  }, [editing]);

  // 지금 폴더가 보이게 하고 포커스를 줌
  const handleEnter = () => {
    const list = listRef.current;
    const current = list.querySelector('[aria-current]');
    if (current) {
      const row = current.closest('li');
      list.scrollTop = Math.max(
        row.offsetTop + row.offsetHeight - list.clientHeight,
        Math.min(list.scrollTop, row.offsetTop),
      );
    }
    const target =
      rootRef.current.querySelector('[aria-current]:not(.Mui-disabled)') ??
      rootRef.current.querySelector('[data-focus]:not(.Mui-disabled)');
    target?.focus({ preventScroll: true });
  };

  const renderInput = (folder) => (
    <FolderNameInput
      initialValue={folder ?? newName}
      validate={(name) =>
        name === '' || (name !== folder && folders.includes(name))
      }
      onDone={(name, restoreFocus) => {
        // 새 폴더는 만든 뒤 메뉴가 닫힘
        if (restoreFocus && folder !== undefined) focusTarget.current = name;
        onSubmit(name);
      }}
      onCancel={(restoreFocus) => {
        if (restoreFocus) focusTarget.current = folder ?? NEW_BUTTON;
        onCancel();
      }}
    />
  );

  const renderRow = (folder) => {
    if (editing?.type === 'rename' && editing.folder === folder) {
      return <ListItem key={folder}>{renderInput(folder)}</ListItem>;
    }

    const shared = folder === SHARED;
    const { name, title } = getLabel(folder);
    const current = folder === currentFolder;
    const manageable = !picking && !shared;

    return (
      <ListItem
        key={folder}
        data-folder={shared ? undefined : folder}
        disablePadding
        sx={rowSx}
        secondaryAction={
          manageable && (
            <IconButton
              aria-label={`${title} 폴더 메뉴`}
              aria-haspopup="menu"
              onClick={(e) =>
                setMenu({ open: true, anchor: e.currentTarget, folder })
              }
            >
              <MoreVertIcon />
            </IconButton>
          )
        }
      >
        {manageable && (
          <IconButton
            data-grip
            aria-label={`${title} 폴더 순서 변경`}
            title="끌어서 순서 변경"
            onPointerDown={(e) => sort.onPointerDown(e, folder)}
            onKeyDown={(e) => sort.onKeyDown(e, folder)}
            sx={{
              position: 'absolute',
              left: 6,
              top: '50%',
              transform: 'translateY(-50%)',
              zIndex: 1,
              p: '3px',
              color: 'text.secondary',
              cursor: 'grab',
              touchAction: 'none',
            }}
          >
            <DragIndicatorIcon />
          </IconButton>
        )}
        <ListItemButton
          data-focus={folder}
          selected={current}
          aria-current={current ? 'true' : undefined}
          disabled={Boolean(picking) && folder === source}
          title={title}
          onClick={() => onSelect(folder)}
        >
          <ListItemIcon>
            <FolderAvatar folder={folder} />
          </ListItemIcon>
          <ListItemText
            primary={name}
            slotProps={{ primary: { noWrap: true } }}
          />
          <Typography variant="caption" color="text.secondary" sx={{ pl: 1 }}>
            {gallery[folder].length}
          </Typography>
        </ListItemButton>
      </ListItem>
    );
  };

  return (
    <>
      <Drawer
        open={open}
        onClose={onClose}
        // 갤러리 창 안에서만 열리게 함
        container={container}
        disableScrollLock
        disableRestoreFocus
        sx={{ position: 'absolute' }}
        slotProps={{
          paper: {
            'aria-label': '폴더',
            sx: {
              position: 'absolute',
              width: 'min(280px, calc(100% - 56px))',
              overflow: 'hidden',
            },
          },
          backdrop: { sx: { position: 'absolute' } },
          transition: { onEnter: handleEnter, onExited },
        }}
      >
        <Box
          ref={rootRef}
          sx={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {picking && (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ px: 2, pt: 2, pb: 0.5 }}
            >
              {PICKING_TEXT[picking]}
            </Typography>
          )}
          <List sx={{ flexShrink: 0 }}>{renderRow(SHARED)}</List>
          <Divider />
          <List ref={listRef} sx={listSx}>
            {movable.map(renderRow)}
            {editing?.type === 'new' ? (
              <ListItem>{renderInput()}</ListItem>
            ) : (
              <ListItem disablePadding sx={rowSx}>
                <ListItemButton data-focus={NEW_BUTTON} onClick={onStartCreate}>
                  <ListItemIcon>
                    <AddIcon />
                  </ListItemIcon>
                  <ListItemText primary="새 폴더" />
                </ListItemButton>
              </ListItem>
            )}
          </List>
          <Divider />
          <Box
            sx={{
              display: 'flex',
              gap: 0.75,
              p: 2,
              color: 'text.secondary',
            }}
          >
            <InfoOutlinedIcon />
            <Typography variant="caption">
              채널 slug와 같은 이름의 폴더는 해당 채널에서 글 작성 시 자동으로
              첨부됩니다.
            </Typography>
          </Box>
        </Box>
      </Drawer>
      <Menu
        open={menu.open}
        anchorEl={menu.anchor}
        onClose={() => setMenu({ ...menu, open: false })}
        slotProps={{
          transition: {
            // 메뉴가 포커스를 되돌린 다음에 실행해야 입력칸과 확인창이 포커스를 지킴
            onExited: () => {
              const action = menuAction.current;
              menuAction.current = null;
              action?.();
            },
          },
        }}
      >
        <MenuItem
          role="menuitemcheckbox"
          aria-checked={channelChecked}
          onClick={() => {
            const { folder } = menu;
            const enabled = !channelChecked;
            menuAction.current = () => onSetChannelFolder(folder, enabled);
            setMenu({ ...menu, open: false });
          }}
        >
          <ListItemIcon>
            {channelChecked ? <CheckBoxIcon /> : <CheckBoxOutlineBlankIcon />}
          </ListItemIcon>
          <ListItemText>채널 폴더</ListItemText>
        </MenuItem>
        <MenuItem
          onClick={() => {
            menuAction.current = () => onStartRename(menu.folder);
            setMenu({ ...menu, open: false });
          }}
        >
          <ListItemIcon>
            <EditIcon />
          </ListItemIcon>
          <ListItemText>이름 수정</ListItemText>
        </MenuItem>
        <MenuItem
          sx={{ color: 'error.main' }}
          onClick={() => {
            menuAction.current = () => onRemove(menu.folder);
            setMenu({ ...menu, open: false });
          }}
        >
          <ListItemIcon sx={{ color: 'inherit' }}>
            <DeleteIcon />
          </ListItemIcon>
          <ListItemText>삭제</ListItemText>
        </MenuItem>
      </Menu>
    </>
  );
}

FolderDrawer.propTypes = {
  container: PropTypes.instanceOf(Element),
  open: PropTypes.bool.isRequired,
  picking: PropTypes.oneOf(['move', 'copy']),
  source: PropTypes.string,
  folders: PropTypes.arrayOf(PropTypes.string).isRequired,
  gallery: PropTypes.objectOf(PropTypes.array).isRequired,
  currentFolder: PropTypes.string.isRequired,
  editing: PropTypes.shape({
    type: PropTypes.oneOf(['new', 'rename']).isRequired,
    folder: PropTypes.string,
  }),
  newName: PropTypes.string.isRequired,
  onClose: PropTypes.func.isRequired,
  onExited: PropTypes.func.isRequired,
  onSelect: PropTypes.func.isRequired,
  onStartCreate: PropTypes.func.isRequired,
  onStartRename: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
  onReorder: PropTypes.func.isRequired,
  onSetChannelFolder: PropTypes.func.isRequired,
};

export default FolderDrawer;

import { useRef } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  Divider,
  IconButton,
  List,
  ListItemButton,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import EditIcon from '@mui/icons-material/Edit';
import FolderIcon from '@mui/icons-material/Folder';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import PublicIcon from '@mui/icons-material/Public';

import { folderSortSx, useFolderSort } from 'components';

import GroupNameInput from './GroupNameInput';
import { ALL, NONE, accentColor, tintColor } from './util';

// 핸들 너비. 핸들이 없는 줄도 같은 자리를 비워 아이콘의 세로선을 맞춤
const GRIP_WIDTH = 20;

// 호버 색은 핸들과 버튼을 포함한 줄 전체에 칠함
const hoverRowSx = {
  borderRadius: 1,
  '&:hover': { bgcolor: 'action.hover' },
  '& .MuiListItemButton-root:hover': { bgcolor: 'transparent' },
};

/**
 * 그룹 목록. drawer면 모바일 사이드 메뉴의 모양으로,
 * 이름 편집/제거 버튼과 선택한 그룹의 채널 수를 보이지 않는다.
 */
function GroupList({
  drawer,
  open,
  groups,
  counts,
  current,
  editing,
  onSelect,
  onStartCreate,
  onStartRename,
  onSubmit,
  onCancel,
  onRemove,
  onReorder,
}) {
  const listRef = useRef(null);
  const sort = useFolderSort({
    listRef,
    names: groups,
    open,
    editing: Boolean(editing),
    onCancelEdit: onCancel,
    onReorder,
  });
  const rowHeight = drawer ? 44 : 38;

  const renderInput = (initialValue) => (
    <GroupNameInput
      initialValue={initialValue}
      height={rowHeight - 4}
      cancelOnOutside={!drawer}
      onSubmit={onSubmit}
      onCancel={onCancel}
    />
  );

  const rowSx = {
    display: 'flex',
    alignItems: 'center',
    height: rowHeight,
    flexShrink: 0,
  };

  const renderRow = (value, label, Icon) => {
    const movable = typeof value === 'string';

    if (!drawer && editing?.type === 'rename' && editing.name === value) {
      return (
        <Box component="li" key={value} data-folder={value} sx={rowSx}>
          {renderInput(value)}
        </Box>
      );
    }

    const selected = value === current;
    const manageable = !drawer && movable && selected;

    return (
      <Box
        component="li"
        key={value}
        data-folder={movable ? value : undefined}
        sx={{
          ...rowSx,
          ...hoverRowSx,
          ...(selected && {
            color: accentColor,
            '&, &:hover': { bgcolor: tintColor },
          }),
        }}
      >
        {movable ? (
          <IconButton
            data-grip
            disableRipple
            aria-label={`${label} 순서 변경, 위아래 화살표 키로 이동`}
            title="끌어서 순서 변경"
            onPointerDown={(e) => sort.onPointerDown(e, value)}
            onKeyDown={(e) => sort.onKeyDown(e, value)}
            sx={{
              width: GRIP_WIDTH,
              height: '100%',
              p: 0,
              borderRadius: 1,
              color: 'text.secondary',
              cursor: 'grab',
              touchAction: 'none',
              '&.Mui-focusVisible': { bgcolor: 'action.focus' },
            }}
          >
            <DragIndicatorIcon fontSize="small" />
          </IconButton>
        ) : (
          <Box sx={{ width: GRIP_WIDTH, flexShrink: 0 }} />
        )}
        <ListItemButton
          aria-current={selected ? 'true' : undefined}
          title={label}
          onClick={() => onSelect(value)}
          sx={{
            flex: 1,
            minWidth: 0,
            height: '100%',
            gap: 1,
            pl: 0,
            pr: 1,
            py: 0,
            borderRadius: 1,
          }}
        >
          <Icon fontSize="small" />
          <Typography variant="body2" noWrap sx={{ flex: 1 }}>
            {label}
          </Typography>
          {!(movable && selected) && (
            <Typography variant="caption" color="text.secondary">
              {counts.get(value)}
            </Typography>
          )}
        </ListItemButton>
        {manageable && (
          <>
            <IconButton
              size="small"
              color="inherit"
              aria-label={`${label} 이름 편집`}
              title="이름 편집"
              onClick={() => onStartRename(value)}
            >
              <EditIcon fontSize="small" />
            </IconButton>
            <IconButton
              size="small"
              color="inherit"
              aria-label={`${label} 제거`}
              title="그룹 제거"
              onClick={() => onRemove(value)}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </>
        )}
      </Box>
    );
  };

  return (
    <List
      ref={listRef}
      sx={{
        position: 'relative',
        flex: 1,
        minHeight: 0,
        overflowY: 'auto',
        scrollbarWidth: 'thin',
        p: 1,
        ...folderSortSx,
      }}
    >
      {renderRow(ALL, '전체', PublicIcon)}
      <Divider component="li" sx={{ my: 1 }} />
      {renderRow(NONE, '그룹 없음', FolderOutlinedIcon)}
      {groups.map((group) => renderRow(group, group, FolderIcon))}
      {editing?.type === 'new' ? (
        <Box component="li" sx={rowSx}>
          {renderInput('')}
        </Box>
      ) : (
        <Box component="li" sx={{ ...rowSx, ...hoverRowSx }}>
          <Box sx={{ width: GRIP_WIDTH, flexShrink: 0 }} />
          <ListItemButton
            onClick={onStartCreate}
            sx={{ height: '100%', gap: 1, pl: 0, py: 0, borderRadius: 1 }}
          >
            <AddIcon fontSize="small" />
            <Typography variant="body2">새 그룹</Typography>
          </ListItemButton>
        </Box>
      )}
    </List>
  );
}

GroupList.propTypes = {
  drawer: PropTypes.bool,
  open: PropTypes.bool.isRequired,
  groups: PropTypes.arrayOf(PropTypes.string).isRequired,
  counts: PropTypes.instanceOf(Map).isRequired,
  current: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
  editing: PropTypes.shape({
    type: PropTypes.oneOf(['new', 'rename']).isRequired,
    name: PropTypes.string,
  }),
  onSelect: PropTypes.func.isRequired,
  onStartCreate: PropTypes.func.isRequired,
  onStartRename: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
  onReorder: PropTypes.func.isRequired,
};

export default GroupList;

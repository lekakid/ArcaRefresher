import { useCallback, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box,
  Button,
  Checkbox,
  Drawer,
  IconButton,
  TextField,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import MenuIcon from '@mui/icons-material/Menu';

import { ConfirmDialog, useAsk } from 'components';

import info from '../info';
import {
  $addChannelsToGroup,
  $addGroup,
  $removeChannelsFromGroup,
  $removeGroup,
  $renameGroup,
  $setGroupOrder,
} from '../slice';
import ChannelRow from './ChannelRow';
import GroupList from './GroupList';
import GroupNameInput from './GroupNameInput';
import SelectionBar from './SelectionBar';
import {
  ALL,
  NONE,
  getChannelInfo,
  matchChannel,
  outlinedIconSx,
} from './util';

/** 편집 창의 본문. 창을 닫으면 선택, 검색어 같은 상태가 사라진다. */
function EditorContent({ subs, mobile, container }) {
  const dispatch = useDispatch();
  const { groupList, channelInfoTable } = useSelector(
    (state) => state[info.id].storage,
  );
  const [confirm, confirmDialog] = useAsk(ConfirmDialog);
  const listRef = useRef(null);
  const [selected, setSelected] = useState(ALL);
  const [selection, setSelection] = useState([]);
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // 다른 탭에서 선택하거나 편집하던 그룹이 없어진 경우
  const missing = typeof selected === 'string' && !groupList.includes(selected);
  const current = missing ? ALL : selected;
  if (missing) {
    setSelected(ALL);
    setSelection([]);
  }
  if (editing?.type === 'rename' && !groupList.includes(editing.name)) {
    setEditing(null);
  }

  const channels = useMemo(
    () =>
      subs.map(({ id, label }) => {
        const channel = getChannelInfo(channelInfoTable, id);
        return { id, label, channel };
      }),
    [subs, channelInfoTable],
  );

  const isUngrouped = useCallback(
    ({ channel }) => !channel.groups.some((group) => groupList.includes(group)),
    [groupList],
  );

  const counts = useMemo(
    () =>
      new Map([
        [ALL, channels.length],
        [NONE, channels.filter(isUngrouped).length],
        ...groupList.map((group) => [
          group,
          channels.filter(({ channel }) => channel.groups.includes(group))
            .length,
        ]),
      ]),
    [channels, groupList, isUngrouped],
  );

  const visible = channels.filter((item) => {
    if (current === NONE && !isUngrouped(item)) return false;
    if (typeof current === 'string' && !item.channel.groups.includes(current)) {
      return false;
    }
    return matchChannel(item.label, item.channel.memo, query);
  });
  // 목록에서 사라진 채널은 선택에서 제외
  const checkedIds = visible
    .map(({ id }) => id)
    .filter((id) => selection.includes(id));
  const allChecked = visible.length > 0 && checkedIds.length === visible.length;

  const changeGroup = (value) => {
    setSelected(value);
    setSelection([]);
    if (listRef.current) listRef.current.scrollTop = 0;
  };

  const handleSelectGroup = (value) => {
    if (value !== current) changeGroup(value);
    setEditing(null);
    setDrawerOpen(false);
  };

  const handleCancel = useCallback(() => setEditing(null), []);

  const handleSubmit = (text) => {
    const name = text.trim();
    const prev = editing?.name;
    setEditing(null);
    if (!name || name === prev) return;

    // 이미 있는 이름이면 새 그룹은 선택만 하고, 이름 편집은 합쳐짐
    if (editing.type === 'new') {
      dispatch($addGroup({ name }));
      setDrawerOpen(false);
    } else {
      dispatch($renameGroup({ prev, next: name }));
    }
    changeGroup(name);
  };

  const handleRemove = async (name) => {
    const result = await confirm({
      title: `‘${name}’ 그룹 제거`,
      content: `채널 ${counts.get(name)}개가 이 그룹에서 빠집니다. 채널 구독은 유지됩니다.`,
      buttonList: [
        { label: '취소', value: false, key: 'Escape' },
        { label: '그룹 제거', value: true, key: 'Enter' },
      ],
    });
    if (!result) return;
    dispatch($removeGroup({ name }));
    changeGroup(ALL);
  };

  const handleReorder = (order) => dispatch($setGroupOrder({ order }));

  const handleSelectAll = () =>
    setSelection(allChecked ? [] : visible.map(({ id }) => id));

  const handleSelect = useCallback((id) => {
    setSelection((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id],
    );
  }, []);

  const handleToggle = useCallback((id) => {
    setOpenId((prev) => (prev === id ? null : id));
  }, []);

  const handleAddSelection = (name) => {
    dispatch($addChannelsToGroup({ ids: checkedIds, name }));
    setSelection([]);
  };

  const handleRemoveSelection = () => {
    const name = typeof current === 'string' ? current : undefined;
    dispatch($removeChannelsFromGroup({ ids: checkedIds, name }));
    setSelection([]);
  };

  let removeLabel;
  if (current === ALL) removeLabel = '모든 그룹에서 빼기';
  else if (current !== NONE) removeLabel = '그룹에서 빼기';

  let currentName = current;
  if (current === ALL) currentName = '전체';
  else if (current === NONE) currentName = '그룹 없음';

  const groupListProps = {
    groups: groupList,
    counts,
    current,
    editing,
    onSelect: handleSelectGroup,
    onStartCreate: () => setEditing({ type: 'new' }),
    onStartRename: (name) => setEditing({ type: 'rename', name }),
    onSubmit: handleSubmit,
    onCancel: handleCancel,
    onRemove: handleRemove,
    onReorder: handleReorder,
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
    setEditing(null);
  };

  const groupBar = (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 0.75,
        px: 1.75,
        py: 1.25,
        flexShrink: 0,
      }}
    >
      {editing?.type === 'rename' ? (
        <GroupNameInput
          initialValue={editing.name}
          height={40}
          withButtons
          onSubmit={handleSubmit}
          onCancel={handleCancel}
        />
      ) : (
        <>
          <Button
            color="inherit"
            startIcon={<MenuIcon />}
            aria-label={`그룹 선택, 현재 ${currentName}`}
            aria-expanded={drawerOpen}
            onClick={() => {
              setEditing(null);
              setDrawerOpen(true);
            }}
            sx={{
              flex: 1,
              minWidth: 0,
              height: 40,
              justifyContent: 'flex-start',
              borderColor: 'divider',
              textTransform: 'none',
            }}
          >
            <Typography variant="body2" noWrap>
              {currentName}
            </Typography>
          </Button>
          {typeof current === 'string' && (
            <>
              <IconButton
                aria-label={`${current} 이름 편집`}
                title="이름 편집"
                onClick={() => setEditing({ type: 'rename', name: current })}
                sx={outlinedIconSx}
              >
                <EditIcon fontSize="small" />
              </IconButton>
              <IconButton
                aria-label={`${current} 제거`}
                title="그룹 제거"
                onClick={() => handleRemove(current)}
                sx={outlinedIconSx}
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            </>
          )}
        </>
      )}
    </Box>
  );

  const selectAll = (
    <Checkbox
      color="primary"
      checked={allChecked}
      indeterminate={checkedIds.length > 0 && !allChecked}
      disabled={visible.length === 0}
      onChange={handleSelectAll}
      slotProps={{ input: { 'aria-label': '보이는 채널 모두 선택' } }}
    />
  );

  let emptyText;
  if (subs.length === 0) emptyText = '구독 중인 채널이 없습니다.';
  else if (query.trim()) emptyText = '검색 결과가 없습니다.';
  else emptyText = '이 그룹에 채널이 없습니다.';
  const showHint =
    subs.length > 0 && !query.trim() && typeof current === 'string';

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          flexDirection: mobile ? 'column' : 'row',
          // 데스크톱은 고정 높이. 화면이 작으면 줄어듦
          ...(mobile ? { flex: 1 } : { height: 560 }),
          minHeight: 0,
          borderTop: 1,
          borderColor: 'divider',
        }}
      >
        {!mobile && (
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              width: 220,
              flexShrink: 0,
              borderRight: 1,
              borderColor: 'divider',
            }}
          >
            <GroupList {...groupListProps} open />
          </Box>
        )}
        <Box
          sx={{
            flex: 1,
            minWidth: 0,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {mobile && groupBar}
          {checkedIds.length > 0 ? (
            <SelectionBar
              checkbox={selectAll}
              count={checkedIds.length}
              mobile={mobile}
              groupList={groupList}
              removeLabel={removeLabel}
              onAdd={handleAddSelection}
              onRemove={handleRemoveSelection}
              onClear={() => setSelection([])}
            />
          ) : (
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                px: 0.75,
                pr: 1.75,
                py: 1,
                // 모바일은 윗줄과 붙임
                ...(mobile ? { pt: 0 } : { minHeight: 57 }),
                flexShrink: 0,
                borderBottom: 1,
                borderColor: 'divider',
              }}
            >
              {selectAll}
              <TextField
                fullWidth
                type="search"
                placeholder="채널 이름, 메모 검색"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                slotProps={{ htmlInput: { 'aria-label': '채널 검색' } }}
              />
              {!mobile && query.trim() && (
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ whiteSpace: 'nowrap' }}
                >
                  {`${visible.length}개`}
                </Typography>
              )}
            </Box>
          )}
          <Box
            ref={listRef}
            sx={{
              flex: 1,
              minHeight: 0,
              overflowY: 'auto',
              scrollbarWidth: 'thin',
            }}
          >
            {visible.map(({ id, label, channel }) => (
              <ChannelRow
                key={id}
                id={id}
                label={label}
                channel={channel}
                groupList={groupList}
                mobile={mobile}
                selected={selection.includes(id)}
                open={openId === id}
                onSelect={handleSelect}
                onToggle={handleToggle}
              />
            ))}
            {visible.length === 0 && (
              <Box
                sx={{
                  px: 2.5,
                  py: 7,
                  textAlign: 'center',
                  color: 'text.secondary',
                }}
              >
                <Typography variant="body2">{emptyText}</Typography>
                {showHint && (
                  <Typography variant="body2">
                    전체에서 채널을 선택해 추가하세요.
                  </Typography>
                )}
              </Box>
            )}
          </Box>
        </Box>
      </Box>
      {mobile && (
        <Drawer
          open={drawerOpen}
          onClose={closeDrawer}
          // 편집 창 안에서만 열리게 함
          container={container}
          disableScrollLock
          sx={{ position: 'absolute' }}
          slotProps={{
            paper: {
              'aria-label': '그룹',
              sx: {
                position: 'absolute',
                width: 'min(280px, 82%)',
                overflow: 'hidden',
              },
            },
            backdrop: { sx: { position: 'absolute' } },
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              pl: 2,
              pr: 1,
              pt: 1,
            }}
          >
            <Typography variant="subtitle1" sx={{ flex: 1, fontWeight: 700 }}>
              그룹
            </Typography>
            <IconButton aria-label="그룹 메뉴 닫기" onClick={closeDrawer}>
              <CloseIcon />
            </IconButton>
          </Box>
          <GroupList {...groupListProps} drawer open={drawerOpen} />
        </Drawer>
      )}
      {confirmDialog}
    </>
  );
}

EditorContent.propTypes = {
  subs: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
    }),
  ).isRequired,
  mobile: PropTypes.bool.isRequired,
  container: PropTypes.instanceOf(Element),
};

export default EditorContent;

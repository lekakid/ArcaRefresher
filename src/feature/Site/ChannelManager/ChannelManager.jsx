import { useCallback, useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box,
  Collapse,
  Divider,
  InputAdornment,
  Link,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Popover,
  Portal,
  TextField,
} from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import FolderIcon from '@mui/icons-material/Folder';
import SearchIcon from '@mui/icons-material/Search';
import StarIcon from '@mui/icons-material/Star';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';

import { NAVIGATION_LOADED } from 'constants/selector';
import { useLoadChecker } from 'core/LoadChecker';

import EditorDialog from './Editor/EditorDialog';
import {
  bestColor,
  bestTextColor,
  getChannelInfo,
  matchChannel,
} from './Editor/util';
import { setNavChannelInfo } from './slice';
import info from './info';

const noWrapSx = {
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
};

function ListFolder({ group, count, children }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <ListItem dense disablePadding>
        <ListItemButton
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
        >
          <ListItemIcon sx={{ minWidth: 32 }}>
            <FolderIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText
            disableTypography
            primary={<Box sx={noWrapSx}>{group}</Box>}
          />
          <Box component="span" sx={{ px: 1, color: 'text.secondary' }}>
            {count}
          </Box>
          <ExpandMoreIcon
            fontSize="small"
            sx={{
              color: 'text.secondary',
              transform: open ? 'rotate(180deg)' : 'none',
              transition: 'transform .15s',
            }}
          />
        </ListItemButton>
      </ListItem>
      <Collapse in={open}>
        <List disablePadding>{children}</List>
      </Collapse>
    </>
  );
}

ListFolder.propTypes = {
  group: PropTypes.string.isRequired,
  count: PropTypes.number.isRequired,
  children: PropTypes.node,
};

function ChannelItem({ id, label, channel, indent }) {
  const { memo, best, cut } = channel;
  const search = new URLSearchParams();
  if (best) search.set('mode', 'best');
  if (cut > 0) search.set('cut', cut);

  const url = new URL(`/b/${id}`, window.location.href);
  url.search = search;

  return (
    <ListItem dense disablePadding>
      <ListItemButton
        component={Link}
        href={url.href}
        underline="none"
        color="inherit"
        sx={{ gap: 1, pl: indent ? 6 : 2 }}
      >
        <ListItemText
          disableTypography
          sx={{ minWidth: 0 }}
          primary={
            <Box sx={noWrapSx}>
              {label}
              {memo && (
                <Box component="span" sx={{ color: 'text.secondary' }}>
                  {` (${memo})`}
                </Box>
              )}
            </Box>
          }
        />
        {(best || cut > 0) && (
          <Box
            component="span"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 1,
              flexShrink: 0,
              fontSize: '0.75rem',
              color: bestTextColor,
            }}
          >
            {best && (
              <Box
                component="span"
                title="개념글 페이지로 이동"
                sx={{ display: 'inline-flex' }}
              >
                <StarIcon
                  titleAccess="개념글 페이지로 이동"
                  sx={{ fontSize: 15, color: bestColor }}
                />
              </Box>
            )}
            {cut > 0 && (
              <Box
                component="span"
                sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.25 }}
              >
                <ThumbUpIcon sx={{ fontSize: 15, color: bestColor }} />
                {`${cut}+`}
              </Box>
            )}
          </Box>
        )}
      </ListItemButton>
    </ListItem>
  );
}

ChannelItem.propTypes = {
  id: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  channel: PropTypes.shape({
    memo: PropTypes.string.isRequired,
    best: PropTypes.bool.isRequired,
    cut: PropTypes.number.isRequired,
  }).isRequired,
  indent: PropTypes.bool,
};

export default function ChannelManager() {
  const dispatch = useDispatch();
  const navLoaded = useLoadChecker(NAVIGATION_LOADED);

  const { enabled, groupList, channelInfoTable } = useSelector(
    (state) => state[info.id].storage,
  );
  const { navChannelInfo } = useSelector((state) => state[info.id]);
  const [container, setContainer] = useState();
  const [anchorEl, setAnchorEl] = useState(null);
  const [open, setOpen] = useState({ subs: false, main: false, editor: false });
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!navLoaded) return undefined;
    if (!enabled) return undefined;
    if (window.location.pathname.includes('/w/')) return undefined;

    const nav = document.querySelector('nav .nav');
    const subsElement = nav.firstElementChild;

    if (!subsElement) return undefined;

    subsElement.style.display = 'none';
    const subs = [
      ...subsElement.querySelectorAll(
        'a.dropdown-item:not([href="/b/my"]):not([href="#"])',
      ),
    ].map((a) => ({
      label: a.firstElementChild.textContent,
      id: a.pathname.split('/').pop(),
    }));
    dispatch(setNavChannelInfo({ subs }));

    const mainContainer = document.createElement('li');
    mainContainer.classList.add('nav-item', 'dropdown');
    const subsContainer = document.createElement('li');
    subsContainer.classList.add('nav-item', 'dropdown');

    nav.insertAdjacentElement('afterbegin', mainContainer);
    nav.insertAdjacentElement('afterbegin', subsContainer);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setContainer({ subs: subsContainer, main: mainContainer });
    return () => {
      subsElement.style.removeProperty('display');
      subsContainer.remove();
      mainContainer.remove();
      setContainer(undefined);
    };
  }, [navLoaded, enabled, dispatch]);

  const handleSubClick = useCallback((e) => {
    e.preventDefault();
    setOpen((prev) => ({
      ...prev,
      subs: true,
    }));
  }, []);

  const handleSubClose = useCallback(() => {
    setOpen((prev) => ({
      ...prev,
      subs: false,
    }));
  }, []);

  const handleEditorOpen = useCallback(() => {
    setOpen((prev) => ({ ...prev, subs: false, editor: true }));
  }, []);

  if (!enabled) return null;

  const channels = navChannelInfo.subs.map(({ id, label }) => ({
    id,
    label,
    channel: getChannelInfo(channelInfoTable, id),
  }));
  const remainChannels = channels.filter(
    ({ channel }) => !channel.groups.some((group) => groupList.includes(group)),
  );
  const empty = groupList.length === 0 && remainChannels.length === 0;

  const renderItem = ({ id, label, channel }, indent) => (
    <ChannelItem
      key={id}
      id={id}
      label={label}
      channel={channel}
      indent={indent}
    />
  );

  const renderNotice = (text, indent) => (
    <ListItem dense sx={{ pl: indent ? 6 : 2, color: 'text.secondary' }}>
      {text}
    </ListItem>
  );

  let menuChildren;
  if (query.trim()) {
    const matched = channels.filter(({ label, channel }) =>
      matchChannel(label, channel.memo, query),
    );
    menuChildren = (
      <>
        {matched.map((item) => renderItem(item))}
        {matched.length === 0 && renderNotice('검색 결과가 없습니다.')}
      </>
    );
  } else {
    menuChildren = (
      <>
        {groupList.map((group) => {
          const grouped = channels.filter(({ channel }) =>
            channel.groups.includes(group),
          );

          return (
            <ListFolder key={group} group={group} count={grouped.length}>
              {grouped.length === 0 &&
                renderNotice('이 그룹은 비어있습니다.', true)}
              {grouped.map((item) => renderItem(item, true))}
            </ListFolder>
          );
        })}
        {groupList.length > 0 && remainChannels.length > 0 && (
          <Divider component="li" />
        )}
        {remainChannels.map((item) => renderItem(item))}
        {empty && renderNotice('구독 채널이 없습니다.')}
        <Divider component="li" />
        <ListItem dense disablePadding>
          <ListItemButton onClick={handleEditorOpen}>
            <ListItemText disableTypography primary="그룹 편집" />
          </ListItemButton>
        </ListItem>
        <ListItem dense disablePadding>
          <ListItemButton
            component={Link}
            href="/b/my"
            underline="none"
            color="inherit"
          >
            <ListItemText
              disableTypography
              primary="구독 중인 채널 전체 보기"
            />
            <ArrowForwardIcon
              fontSize="small"
              sx={{ color: 'text.secondary' }}
            />
          </ListItemButton>
        </ListItem>
      </>
    );
  }

  return (
    <>
      {container?.subs && (
        <Portal container={container.subs}>
          <a
            ref={setAnchorEl}
            aria-expanded="false"
            className="nav-link dropdown-toggle"
            href="#"
            onClick={handleSubClick}
          >
            구독
            <span className="d-none d-md-inline"> </span>
            <span className="d-none d-md-inline">채널</span>
            {'\n'}
          </a>
          <Popover
            anchorEl={anchorEl}
            anchorOrigin={{ horizontal: 'center', vertical: 'bottom' }}
            transformOrigin={{ horizontal: 'center', vertical: 'top' }}
            transitionDuration={150}
            disableScrollLock
            open={open.subs}
            onClose={handleSubClose}
            // 사이트 단축키로 새지 않게 함
            onKeyDown={(e) => e.stopPropagation()}
            slotProps={{
              paper: {
                sx: {
                  display: 'flex',
                  flexDirection: 'column',
                  width: 340,
                  maxWidth: 'calc(100% - 32px)',
                  overflow: 'hidden',
                },
              },
              transition: { onExited: () => setQuery('') },
            }}
          >
            <Box sx={{ p: 1, borderBottom: 1, borderColor: 'divider' }}>
              <TextField
                fullWidth
                type="search"
                placeholder="구독 채널 검색"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                slotProps={{
                  htmlInput: { 'aria-label': '구독 채널 검색' },
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon fontSize="small" />
                      </InputAdornment>
                    ),
                  },
                }}
              />
            </Box>
            <List sx={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
              {menuChildren}
            </List>
          </Popover>
        </Portal>
      )}
      <EditorDialog
        subs={navChannelInfo.subs}
        open={open.editor}
        onClose={() => setOpen((prev) => ({ ...prev, editor: false }))}
      />
    </>
  );
}

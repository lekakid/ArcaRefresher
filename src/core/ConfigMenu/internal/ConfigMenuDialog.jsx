import { GM_info } from '$';
import {
  Fragment,
  memo,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import {
  AppBar,
  Box,
  Dialog,
  Divider,
  Drawer,
  IconButton,
  InputAdornment,
  List,
  ListItem,
  Stack,
  TextField,
  Toolbar,
  Typography,
  useMediaQuery,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import MenuIcon from '@mui/icons-material/Menu';
import ClearIcon from '@mui/icons-material/Clear';
import SearchIcon from '@mui/icons-material/Search';

import { ModuleLoadBoundary } from 'core/ModuleLoadBoundary';
import { menuGroup } from 'core/group';

import DrawerGroup from './DrawerGroup';
import DrawerItem from './DrawerItem';
import { setOpen, setDrawer, setSelection, setGroup, setQuery } from '../slice';
import {
  ConfigIdContext,
  SearchContext,
  tokenize,
  useSearchScope,
} from '../hooks';
import info from '../info';

// 그룹 정보 (feature/{GROUP_NAME}/group.jsx, system/group.jsx, core/group.jsx)
const groupInfos = import.meta.glob(
  ['/src/feature/*/group.jsx', '/src/system/group.jsx', '!/src/feature/_*/**'],
  { eager: true, import: 'default' },
);
const groupList = [...Object.values(groupInfos), menuGroup].sort(
  (a, b) => a.order - b.order,
);

// 설정 메뉴 정보 (feature/{GROUP_NAME}/{FEATURE_NAME}/ConfigMenu/index.jsx)
const menuInfos = import.meta.glob(
  ['/src/feature/*/*/ConfigMenu/index.jsx', '!/src/feature/_*/**'],
  { eager: true, import: 'default' },
);
const coreMenuInfos = import.meta.glob(['/src/core/*/ConfigMenu/index.jsx'], {
  eager: true,
  import: 'default',
});
const systemMenuInfos = import.meta.glob(
  ['/src/system/*/ConfigMenu/index.jsx'],
  { eager: true, import: 'default' },
);
const menuList = [
  ...Object.values(menuInfos),
  ...Object.values(coreMenuInfos),
  ...Object.values(systemMenuInfos),
].sort((a, b) => {
  // 그룹 정렬
  if (a.group.order - b.group.order > 0) return 1;
  if (a.group.order - b.group.order < 0) return -1;

  // 메뉴 정렬
  if (!a.order && !b.order) {
    if (a.label > b.label) return 1;
    if (a.label < b.label) return -1;
  }
  if (!a.order) return 1;
  if (!b.order) return -1;
  return a.order - b.order;
});

// 전체 화면으로 여는 조건. 태블릿은 창으로 열고, 가로로 눕힌 휴대폰은 높이가 낮아 전체 화면으로 연다.
// 메뉴를 버튼으로 여닫는 조건(lg 미만)과는 다르다.
const FULL_SCREEN_QUERY =
  '(max-width: 719.95px), (max-width: 1199.95px) and (max-height: 599.95px)';

function ConfigMenuSearchField() {
  const dispatch = useDispatch();
  const query = useSelector((state) => state[info.id].query);
  const input = useRef(null);

  const handleClear = useCallback(() => {
    dispatch(setQuery(''));
    input.current.focus();
  }, [dispatch]);

  return (
    <TextField
      fullWidth
      size="small"
      placeholder="설정 검색"
      inputRef={input}
      value={query}
      onChange={(e) => dispatch(setQuery(e.target.value))}
      slotProps={{
        htmlInput: { 'aria-label': '설정 검색' },
        input: {
          // 아이콘과 글자를 DrawerItem의 위치에 맞춘다
          sx: { paddingLeft: 1 },
          startAdornment: (
            <InputAdornment
              position="start"
              sx={{ minWidth: 36, marginRight: 0 }}
            >
              <SearchIcon />
            </InputAdornment>
          ),
          endAdornment: query && (
            <InputAdornment position="end">
              <IconButton
                size="small"
                edge="end"
                aria-label="검색어 지우기"
                onClick={handleClear}
              >
                <ClearIcon fontSize="small" />
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}

function ConfigMenuSideNavigation() {
  const dispatch = useDispatch();
  const mobile = useMediaQuery((theme) => theme.breakpoints.down('lg'));
  const group = useSelector((state) => state[info.id].group);

  const handleItemClick = useCallback(
    (key) => {
      dispatch(setSelection(key));
      if (mobile) dispatch(setDrawer(false));
    },
    [mobile, dispatch],
  );

  const handleGroupClick = useCallback(
    (key) => {
      dispatch(setGroup(key));
    },
    [dispatch],
  );

  const selectedGroup = group ?? groupList[0].id;

  return (
    <List disablePadding>
      <DrawerItem
        key="all"
        configKey="all"
        icon={<MenuIcon />}
        onClick={handleItemClick}
      >
        전체 설정
      </DrawerItem>
      {!mobile && (
        <ListItem sx={{ paddingX: 1, paddingTop: 0 }}>
          <ConfigMenuSearchField />
        </ListItem>
      )}
      <Divider />
      {groupList.map((g, index) => {
        const innerList = menuList
          .filter((m) => m.group === g)
          .map((m) => (
            <DrawerItem
              key={m.id}
              sx={{
                paddingLeft: g.label ? 4 : undefined,
              }}
              divider={m.order === -1}
              icon={<m.Icon />}
              configKey={m.id}
              onClick={handleItemClick}
            >
              {m.label}
            </DrawerItem>
          ));

        return (
          <Fragment key={g.id}>
            {g.label && (
              <DrawerGroup
                groupIcon={<g.Icon />}
                groupText={g.label}
                groupKey={g.id}
                open={g.id === selectedGroup}
                onClick={handleGroupClick}
              >
                {innerList}
                {groupList.length - 2 !== index && <Divider />}
              </DrawerGroup>
            )}
            {!g.label && (
              <>
                <Divider />
                {innerList}
              </>
            )}
          </Fragment>
        );
      })}
    </List>
  );
}

const ConfigMenuUnit = memo(function ConfigMenuUnit({ label, View }) {
  const scope = useSearchScope(label);
  const searching = scope.tokens.length > 0;

  // 검색을 시작하거나 지울 때 View가 다시 마운트되지 않도록 항상 감싼다
  return (
    <Stack
      sx={[
        { gap: 1 },
        searching && {
          '&:not(:has([data-config-match]))': { display: 'none' },
        },
      ]}
    >
      <Typography variant="subtitle1">{label}</Typography>
      <SearchContext.Provider value={scope}>
        <View />
      </SearchContext.Provider>
    </Stack>
  );
});

ConfigMenuUnit.propTypes = {
  label: PropTypes.string,
  View: PropTypes.elementType,
};

function ConfigMenuContentArea() {
  const mobile = useMediaQuery((theme) => theme.breakpoints.down('lg'));
  const open = useSelector((state) => state[info.id].open);
  const selection = useSelector((state) => state[info.id].selection);

  const query = useSelector((state) => state[info.id].query);

  const root = useRef(null);
  const [loadCount, setLoadCount] = useState(2);

  // 입력이 밀리지 않도록 검색 결과는 늦게 갱신한다
  const deferredQuery = useDeferredValue(query);
  const searchScope = useMemo(
    () => ({ tokens: tokenize(deferredQuery), labels: [] }),
    [deferredQuery],
  );
  const searching = searchScope.tokens.length > 0;
  const renderAll = selection === 'all' || searching;

  // 전체 메뉴를 그리는게 아닐 때 렌더 상태 초기화
  if (!renderAll && loadCount !== 2) {
    setLoadCount(2);
  }

  // 설정 메뉴나 검색어 변경 시 스크롤 초기화
  useEffect(() => {
    root.current.scrollTo(0, 0);
  }, [selection, deferredQuery]);

  // 전체 설정 렌더 조절
  useEffect(() => {
    if (!open) return;
    if (!renderAll) return;
    if (loadCount >= menuList.length) return;

    const id = requestAnimationFrame(() => setLoadCount((c) => c + 4));
    return () => cancelAnimationFrame(id);
  }, [open, loadCount, renderAll]);

  return (
    <Stack sx={{ width: '100%', minWidth: 0, minHeight: 0 }}>
      {/* 좁은 화면에서는 메뉴가 검색 결과를 가리므로 내용 위에 둔다 */}
      {mobile && (
        <>
          <Box sx={{ paddingX: 3, paddingY: 2 }}>
            <ConfigMenuSearchField />
          </Box>
          <Divider />
        </>
      )}
      <Stack
        ref={root}
        sx={[
          {
            flexGrow: 1,
            minHeight: 0,
            padding: 3,
            overflowY: 'auto',
            gap: 1,
          },
          searching && {
            '&:has([data-config-match]) > [data-config-empty]': {
              display: 'none',
            },
          },
        ]}
      >
        <SearchContext.Provider value={searchScope}>
          {menuList
            .filter(
              ({ id }, index) =>
                (renderAll && index < loadCount) || selection === id,
            )
            .map(({ id, label, View }) => (
              <ModuleLoadBoundary
                key={id}
                moduleId={id}
                text={`[${id}] 설정을 불러오는 중 처리하지 못하는 오류가 발생했습니다.`}
              >
                <ConfigIdContext.Provider value={id}>
                  <ConfigMenuUnit label={label} View={View} />
                </ConfigIdContext.Provider>
              </ModuleLoadBoundary>
            ))}
        </SearchContext.Provider>
        {searching && loadCount >= menuList.length && (
          <Typography
            data-config-empty
            align="center"
            sx={{ color: 'text.secondary' }}
          >
            검색 결과가 없습니다.
          </Typography>
        )}
      </Stack>
    </Stack>
  );
}

function ConfigMenuDialog() {
  const dispatch = useDispatch();
  const mobile = useMediaQuery((theme) => theme.breakpoints.down('lg'));
  const fullScreen = useMediaQuery(FULL_SCREEN_QUERY);
  const open = useSelector((state) => state[info.id].open);
  const drawer = useSelector((state) => state[info.id].drawer);
  const opacity = useSelector((state) => state[info.id].opacity);
  const query = useSelector((state) => state[info.id].query);

  // 모바일 환경
  useEffect(() => {
    if (mobile) dispatch(setDrawer(false));
  }, [dispatch, mobile]);

  const handleConfigClose = useCallback(() => {
    if (mobile) dispatch(setDrawer(false));
    dispatch(setOpen(false));
  }, [dispatch, mobile]);

  // Esc는 검색어가 있으면 창을 닫지 않고 검색어만 지운다
  const handleDialogClose = useCallback(
    (e, reason) => {
      if (reason === 'escapeKeyDown') {
        // 한글 조합 중의 Esc는 무시한다
        if (e.nativeEvent.isComposing) return;
        if (query) {
          dispatch(setQuery(''));
          return;
        }
      }
      handleConfigClose();
    },
    [dispatch, query, handleConfigClose],
  );

  const handleDrawerToggle = useCallback(() => {
    dispatch(setDrawer(!drawer));
  }, [dispatch, drawer]);

  return (
    <Dialog
      fullScreen={fullScreen}
      fullWidth
      maxWidth="md"
      keepMounted
      slotProps={{
        backdrop: {
          invisible: opacity !== 1,
        },
        transition: {
          mountOnEnter: true,
        },
        paper: {
          sx: {
            // 태블릿에서는 메뉴가 숨겨지므로 창을 좁히고, 낮아지지 않게 한다
            maxWidth: mobile && !fullScreen ? 700 : undefined,
            aspectRatio: mobile ? '1/1' : '9/7',
          },
          square: true,
          elevation: 0,
        },
      }}
      open={open}
      onClose={handleDialogClose}
    >
      <AppBar position="relative">
        <Toolbar>
          {mobile && (
            <IconButton
              size="large"
              color="inherit"
              onClick={handleDrawerToggle}
            >
              <MenuIcon />
            </IconButton>
          )}
          <Typography variant="h5" component="div" sx={{ flexGrow: 1 }}>
            {`Arca Refresher ${GM_info.script.version}`}
          </Typography>
          <IconButton size="large" color="inherit" onClick={handleConfigClose}>
            <CloseIcon />
          </IconButton>
        </Toolbar>
      </AppBar>
      <Stack
        direction="row"
        sx={{
          position: 'relative',
          minHeight: 0,
          height: '100%',
          overflow: 'hidden',
        }}
      >
        <Drawer
          variant={mobile ? 'temporary' : 'permanent'}
          ModalProps={{ disablePortal: true, keepMounted: true }}
          // 창으로 열 때는 메뉴와 배경이 창 밖으로 나가지 않게 한다
          sx={mobile && !fullScreen ? { position: 'absolute' } : undefined}
          slotProps={{
            backdrop: {
              sx: fullScreen ? undefined : { position: 'absolute' },
            },
            paper: {
              sx: {
                position: 'relative',
                width: 240,
                sm: {
                  zIndex: (theme) => theme.zIndex.appBar - 1,
                },
              },
            },
          }}
          open={!mobile || drawer}
          onClose={handleDrawerToggle}
        >
          <ConfigMenuSideNavigation />
        </Drawer>
        <ConfigMenuContentArea />
      </Stack>
    </Dialog>
  );
}

export default ConfigMenuDialog;

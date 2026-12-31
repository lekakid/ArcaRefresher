import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector, useStore } from 'react-redux';
import PropTypes from 'prop-types';
import {
  Alert,
  Box,
  Button,
  Paper,
  Portal,
  Stack,
  useMediaQuery,
} from '@mui/material';

import { ConfirmDialog, useAsk } from 'components';
import { useChannelNames } from 'core/ChannelName';
import { useSnackbarAlert } from 'core/SnackbarAlert';

import { channelId, getAppliedName } from '../func/channel';
import { countChanges, createDraft, getTarget, toChanges } from '../func/draft';
import { toHex } from '../func/siteColors';
import { isSiteBlack } from '../func/themeView';
import info from '../info';
import { $applyChanges, $set, setDraft } from '../slice';
import { ColorList, PickedColors } from './Colors';
import PageSpace, {
  BOTTOM_HEIGHT,
  SHEET_HEIGHT,
  SIDE_WIDTH,
} from './PageSpace';
import PickOverlay from './PickOverlay';
import ThemeMenu from './ThemeMenu';
import Toolbar from './Toolbar';
import useDrag from './useDrag';
import useSiteColors from './useSiteColors';

const LEAVE_BUTTONS = [
  { label: '취소', value: 'stay', key: 'Escape' },
  { label: '저장 안 함', value: 'drop' },
  { label: '저장', value: 'save', variant: 'contained' },
];

const PLACEMENT = {
  float: {
    right: 20,
    bottom: 20,
    width: SIDE_WIDTH,
    height: 'min(600px, calc(100vh - 40px))',
    borderRadius: 2,
    boxShadow: 8,
  },
  left: { top: 0, bottom: 0, left: 0, width: SIDE_WIDTH, borderRadius: 0 },
  right: { top: 0, bottom: 0, right: 0, width: SIDE_WIDTH, borderRadius: 0 },
  bottom: {
    left: 0,
    right: 0,
    bottom: 0,
    height: BOTTOM_HEIGHT,
    borderRadius: 0,
  },
  sheet: {
    left: 0,
    right: 0,
    bottom: 0,
    height: SHEET_HEIGHT,
    borderRadius: '12px 12px 0 0',
  },
};

const stopPropagation = (e) => e.stopPropagation();

/** 저장한 테마가 지금 화면에 보이지 않으면 그 이유를 반환합니다. */
function getHiddenReason(storage, name, channelNames) {
  if (!storage.enabled) {
    return '테마 커스텀 사용이 꺼져 있어 화면에는 적용되지 않습니다.';
  }
  const applied = getAppliedName(storage);
  if (name === undefined || applied === name) return '';
  if (channelId && applied === channelId) {
    return '이 채널에는 채널 테마가 우선 적용됩니다.';
  }
  if (Object.hasOwn(channelNames, name)) {
    return `${channelNames[name]} 채널에서 적용됩니다.`;
  }
  return '전체 적용 테마가 아니어서 화면에는 적용되지 않습니다.';
}

function Panel({ draft }) {
  const dispatch = useDispatch();
  const store = useStore();
  const storage = useSelector((state) => state[info.id].storage);
  const channelNames = useChannelNames();
  const notify = useSnackbarAlert();
  const [confirm, confirmDialog] = useAsk(ConfirmDialog);
  const mobile = useMediaQuery('(max-width:600px)');
  const { siteColors, failed } = useSiteColors();

  const [picking, setPicking] = useState(false);
  const [picked, setPicked] = useState(null);
  const [query, setQuery] = useState('');
  const bodyRef = useRef(null);
  const panelRef = useRef(null);

  const position = mobile ? 'sheet' : storage.panel;
  const placement = PLACEMENT[position] ? position : 'float';
  const drag = useDrag(placement === 'float', panelRef);

  const target = getTarget(draft);
  const count = countChanges(draft);

  const getDraft = useCallback(() => store.getState()[info.id].draft, [store]);
  const getStorage = useCallback(
    () => store.getState()[info.id].storage,
    [store],
  );
  const update = useCallback(
    (change) => dispatch(setDraft({ ...getDraft(), ...change(getDraft()) })),
    [dispatch, getDraft],
  );
  const updateTheme = useCallback(
    (id, change) =>
      update(({ themes }) => ({
        themes: themes.map((theme) =>
          theme.id === id ? { ...theme, ...change(theme) } : theme,
        ),
      })),
    [update],
  );

  const togglePicking = useCallback((value) => {
    setPicking(value);
    setPicked(null);
    bodyRef.current?.scrollTo(0, 0);
  }, []);

  const pick = useCallback((element) => {
    setPicked(element);
    bodyRef.current?.scrollTo(0, 0);
  }, []);

  // 패널 밖에 포커스가 있을 때의 Esc
  useEffect(() => {
    if (!picking) return undefined;

    const handleKeyDown = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      e.stopPropagation();
      togglePicking(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [picking, togglePicking]);

  const black = isSiteBlack();
  const defaults =
    draft.mode === 'dark' && black ? siteColors.black : siteColors[draft.mode];

  const changeColor = useCallback(
    (key, color) => {
      const { target: id, mode } = getDraft();
      updateTheme(id, (theme) => {
        const colors = { ...theme[mode] };
        // 사이트의 색과 같으면 저장하지 않는다.
        const hex = toHex(color);
        if (!hex || hex === toHex(defaults[key])) delete colors[key];
        else colors[key] = color;
        return { [mode]: colors };
      });
    },
    [defaults, getDraft, updateTheme],
  );

  const palette = {
    siteColors,
    defaults,
    colors: target?.[draft.mode] ?? {},
    disabled: !target,
    rowKey: `${draft.target} ${draft.mode}`,
    onChange: changeColor,
  };

  // 저장하지 않은 변경이 있으면 묻는다. 계속하면 true
  const leave = async (message) => {
    const changes = countChanges(getDraft());
    if (!changes) return true;

    const answer = await confirm({
      title: '변경 내용을 저장할까요?',
      content: `저장하지 않은 변경이 ${changes}개 있습니다. ${message}`,
      buttonList: LEAVE_BUTTONS,
    });
    return answer === 'save' || answer === 'drop' ? answer : false;
  };

  // 저장하거나 버린 뒤 저장값으로 새 초안을 만든다.
  const restart = (answer, name) => {
    const { mode } = getDraft();
    if (answer === 'save') dispatch($applyChanges(toChanges(getDraft())));
    dispatch(setDraft(createDraft(getStorage(), { target: name, mode })));
  };

  const handleSelect = async (id) => {
    if (id === draft.target) return;

    const next = draft.themes.find((theme) => theme.id === id);
    const answer = await leave('다른 테마로 이동하기 전에 저장할 수 있습니다.');
    if (!answer) return;
    if (answer === true) {
      update(({ mode }) => ({
        target: id,
        mode: next?.single ? 'light' : mode,
      }));
      return;
    }
    // 저장하지 않으면 추가하거나 이름을 바꾼 것은 저장된 이름으로 찾는다.
    restart(answer, answer === 'save' ? next?.name : next?.origin);
  };

  const handleRequestAdd = async () => {
    const answer = await leave('새 테마를 추가하기 전에 저장할 수 있습니다.');
    if (!answer) return false;
    if (answer !== true) {
      restart(answer, answer === 'save' ? target?.name : target?.origin);
    }
    return true;
  };

  const handleAdd = (name) => {
    const theme = {
      id: crypto.randomUUID(),
      origin: null,
      name,
      single: false,
      light: {},
      dark: {},
    };
    update(({ themes }) => ({ themes: [...themes, theme], target: theme.id }));
  };

  const handleRemove = (id) => {
    update(({ themes, current, target: targetId, mode }) => {
      const index = themes.findIndex((theme) => theme.id === id);
      const rest = themes.filter((theme) => theme.id !== id);
      const next =
        targetId === id ? (rest[index] ?? rest[index - 1]) : undefined;
      return {
        themes: rest,
        current: current === id ? '' : current,
        target: targetId === id ? (next?.id ?? '') : targetId,
        mode: next?.single ? 'light' : mode,
      };
    });
  };

  const handleSave = () => {
    const name = target?.name;
    if (count) dispatch($applyChanges(toChanges(getDraft())));
    dispatch(setDraft(null));

    const reason = getHiddenReason(getStorage(), name, channelNames);
    if (reason) notify({ msg: `저장했습니다. ${reason}`, time: 5000 });
  };

  const handleKeyDown = (e) => {
    // 패널에서 누른 키가 사이트 단축키를 실행하지 않게 한다.
    e.stopPropagation();
    if (e.key === 'Escape' && picking) togglePicking(false);
  };

  let content;
  if (failed) {
    content = (
      <Alert severity="warning" sx={{ m: 1.5 }}>
        사이트의 색상을 읽지 못했습니다. 페이지를 새로고침해 주세요. 저장한
        테마는 계속 적용됩니다.
      </Alert>
    );
  } else if (!siteColors.names.length) {
    content = (
      <Box sx={{ p: 3, textAlign: 'center', color: 'text.secondary' }}>
        색상을 불러오는 중입니다.
      </Box>
    );
  } else if (picking) {
    content = (
      <PickedColors
        element={picked}
        mode={draft.mode}
        palette={palette}
        wide={placement === 'bottom'}
        onPick={pick}
      />
    );
  } else {
    content = (
      <ColorList
        palette={palette}
        query={query}
        wide={placement === 'bottom'}
        onQuery={setQuery}
      />
    );
  }

  return (
    <>
      <PageSpace position={placement} />
      {picking && !!siteColors.names.length && (
        <PickOverlay picked={picked} onPick={pick} />
      )}
      <Portal>
        <Paper
          ref={panelRef}
          role="region"
          tabIndex={-1}
          aria-label="테마 편집"
          elevation={6}
          sx={{
            position: 'fixed',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            boxSizing: 'border-box',
            textAlign: 'left',
            outline: 'none',
            // 사이트와 떠 있는 버튼보다 위, 창과 목록보다 아래
            zIndex: (theme) => theme.zIndex.modal - 10,
            ...PLACEMENT[placement],
          }}
          style={
            drag.position
              ? { ...drag.position, right: 'auto', bottom: 'auto' }
              : undefined
          }
          onKeyDown={handleKeyDown}
          onKeyUp={stopPropagation}
          onKeyPress={stopPropagation}
        >
          <Stack
            direction="row"
            sx={(theme) => ({
              alignItems: 'center',
              px: 1,
              py: placement === 'bottom' ? 0.25 : 0.75,
              flexShrink: 0,
              color: '#fff',
              bgcolor:
                theme.palette.mode === 'dark'
                  ? '#3d414d'
                  : theme.palette.primary.main,
              cursor: placement === 'float' ? 'move' : 'default',
              touchAction: placement === 'float' ? 'none' : 'auto',
              userSelect: 'none',
            })}
            {...drag.handlers}
          >
            <ThemeMenu
              themes={draft.themes}
              target={draft.target}
              current={draft.current}
              panelRef={panelRef}
              onSelect={handleSelect}
              onStar={(id) => update(() => ({ current: id }))}
              onRequestAdd={handleRequestAdd}
              onAdd={handleAdd}
              onRename={(id, name) => updateTheme(id, () => ({ name }))}
              onRemove={handleRemove}
            />
          </Stack>
          <Toolbar
            picking={picking}
            mode={draft.mode}
            single={!!target?.single}
            singleDisabled={!target}
            position={placement === 'sheet' ? 'float' : placement}
            showPosition={!mobile}
            onPicking={togglePicking}
            onMode={(mode) => update(() => ({ mode }))}
            onSingle={(single) => {
              updateTheme(draft.target, () => ({ single }));
              if (single) update(() => ({ mode: 'light' }));
            }}
            onPosition={(value) => dispatch($set({ key: 'panel', value }))}
          />
          <Box ref={bodyRef} sx={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
            {content}
          </Box>
          <Stack
            direction="row"
            sx={{
              alignItems: 'center',
              gap: 1,
              px: 1.75,
              py: placement === 'bottom' ? 0.75 : 1.25,
              borderTop: 1,
              borderColor: 'divider',
              flexShrink: 0,
            }}
          >
            <Box sx={{ flex: 1, fontSize: 13, color: 'text.secondary' }}>
              {count ? `${count}개 변경됨` : '변경 없음'}
            </Box>
            <Button size="small" onClick={() => dispatch(setDraft(null))}>
              취소
            </Button>
            <Button
              size="small"
              variant="contained"
              disabled={!count}
              onClick={handleSave}
            >
              저장
            </Button>
          </Stack>
        </Paper>
      </Portal>
      {confirmDialog}
    </>
  );
}

Panel.propTypes = {
  draft: PropTypes.shape({
    themes: PropTypes.array.isRequired,
    target: PropTypes.string.isRequired,
    current: PropTypes.string.isRequired,
    mode: PropTypes.oneOf(['light', 'dark']).isRequired,
  }).isRequired,
};

export default Panel;

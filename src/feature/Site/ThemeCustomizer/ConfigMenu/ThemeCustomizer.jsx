import { useCallback, useMemo, useRef, useState, memo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Paper,
  Typography,
  MenuItem,
  Box,
  ButtonGroup,
  Button,
  Tooltip,
  Select,
  useMediaQuery,
  Stack,
  TextField,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import LabelIcon from '@mui/icons-material/Label';

import { toChannelLabel, useChannelNames } from 'core/ChannelName';
import {
  ConfigSection,
  CustomRow,
  SelectRow,
  SwitchRow,
} from 'core/ConfigMenu/component';

import { ConfirmDialog, useAsk } from 'component';
import info from '../info';
import { $setCurrent, $setPreset, $renamePreset } from '../slice';
import PresetEditor from './PresetEditor';

const createRow = (key, primary, secondary = '') => ({
  key,
  primary,
  secondary,
});

const groups = [
  {
    key: 'layout',
    text: '배경 및 외곽선',
    rows: [
      createRow('bg-navbar', '상단 네비게이션 바'),
      createRow('bg-body', '사이트 배경'),
      createRow('bg-main', '컨텐츠 영역 배경'),
      createRow('bg-footer', '최하단 푸터'),
      createRow('bd-navbar', '상단 네비게이션 바 경계선'),
      createRow('bd-outer', '외부 경계선'),
      createRow('bd-inner', '내부 경계선'),
      createRow('bg-focus', '게시물 포커스'),
    ],
  },
  {
    key: 'detail',
    text: '세부 요소',
    rows: [
      createRow('bg-dropdown', '드롭다운 메뉴'),
      createRow('bg-input', '입력칸'),
      createRow('text-color', '텍스트(기본)'),
      createRow('article-visited', '조회한 게시물'),
      createRow('text-muted', '비활성화'),
      createRow('link-color', '링크'),
      createRow('board-category', '글머리 배경'),
      createRow('board-category-text', '글머리 텍스트'),
      createRow('user-icon-fixed', '고정닉'),
      createRow('user-icon-public', '반고정닉'),
      createRow('bd-btn-hover', '버튼 포커스'),
      createRow('bg-highlight', '새 댓글 강조'),
      createRow('bg-highlight-user', '게시물 작성자 강조'),
      createRow('bg-link-card', '댓글 링크 카드'),
      createRow('bg-link-card-thumbnail', '댓글 링크 카드 빈 섬네일'),
      createRow('link-card-focus', '댓글 링크 카드 포커스'),
    ],
  },
  {
    key: 'wiki',
    text: '채널위키',
    rows: [
      createRow('broken-link-color', '문서가 없는 링크'),
      createRow('text-highlight', '검색 결과'),
      createRow('text-color-reverse', '텍스트(반전)'),
    ],
  },
];

// 프리셋 선택 행과 편집기 행은 함께 검색된다
const presetKeywords = [
  '프리셋 선택',
  '프리셋 추가',
  '프리셋 이름 변경',
  '프리셋 삭제',
  ...groups.flatMap(({ text, rows }) => [
    text,
    ...rows.flatMap(({ primary, secondary }) => [primary, secondary]),
  ]),
];

const defaultPreset = {
  'bg-navbar': '#3d414d',
  'bg-body': '#eee',
  'bg-main': '#fff',
  'bg-footer': '#fff',
  'bd-navbar': '#3d414d',
  'bd-outer': '#bbb',
  'bd-inner': '#ddd',
  'bg-focus': '#eee',
  'bg-dropdown': '#fff',
  'bg-input': '#fff',
  'text-color': '#000000',
  'article-visited': '#bbb',
  'text-muted': '#666666',
  'link-color': '#0275d8',
  'board-category': '#42464f',
  'board-category-text': '#ffffff',
  'user-icon-fixed': '#777',
  'user-icon-public': '#777',
  'bd-btn-hover': '#007bff',
  'bg-highlight': '#fff4cc',
  'bg-highlight-user': '#efdf25cf',
  'bg-link-card': '#F9F9F9',
  'bg-link-card-thumbnail': '#EFEFEF',
  'link-card-focus': '#eee',
  'broken-link-color': 'red',
  'text-highlight': 'yellow',
  'text-color-reverse': '#d3d3d3',
};

function ThemeCustomizer() {
  const dispatch = useDispatch();
  const [confirm, confirmDialog] = useAsk(ConfirmDialog);
  const mobile = useMediaQuery((theme) => theme.breakpoints.down('lg'));

  const { current: currentPresetKey, theme } = useSelector(
    (state) => state[info.id].storage,
  );
  const channelNames = useChannelNames();
  const [editingPresetKey, setEditingPresetKey] = useState('');
  const confirmInputRef = useRef('');
  const editingPreset = useMemo(
    () => ({
      ...defaultPreset,
      ...theme[editingPresetKey],
    }),
    [editingPresetKey, theme],
  );

  const handleTargetPreset = useCallback((e) => {
    setEditingPresetKey(e.target.value);
  }, []);

  const handleAdd = useCallback(async () => {
    const result = await confirm({
      title: '추가할 프리셋 이름',
      content: (
        <>
          <Typography variant="body2">
            채널 slug로 지정 시 해당 채널에 항상 적용되는 테마가 됩니다.
          </Typography>
          <TextField fullWidth inputRef={confirmInputRef} />
        </>
      ),
      buttonList: [
        {
          label: '확인',
          value: () => confirmInputRef.current.value,
          key: 'Enter',
        },
        {
          label: '취소',
          value: false,
          key: 'Escape',
          variant: 'contained',
        },
      ],
    });
    if (!result) return;

    if (!theme[result])
      dispatch($setPreset({ key: result, preset: { ...defaultPreset } }));
    setEditingPresetKey(result);
  }, [theme, confirm, dispatch]);

  const handleRename = useCallback(async () => {
    const result = await confirm({
      title: '프리셋 이름 변경',
      content: (
        <>
          <Typography variant="body2">
            채널 slug로 지정 시 해당 채널에 항상 적용되는 테마가 됩니다.
          </Typography>
          <TextField
            fullWidth
            inputRef={confirmInputRef}
            defaultValue={editingPresetKey}
          />
        </>
      ),
      buttonList: [
        {
          label: '확인',
          value: () => confirmInputRef.current.value,
          key: 'Enter',
        },
        { label: '취소', value: false, key: 'Escape', variant: 'contained' },
      ],
    });
    if (!result) return;
    if (editingPresetKey === result || theme[result]) return;

    dispatch($renamePreset({ prev: editingPresetKey, next: result }));
    setEditingPresetKey(result);
  }, [editingPresetKey, theme, confirm, dispatch]);

  const handleRemove = useCallback(async () => {
    const result = await confirm({
      title: '프리셋 삭제',
      content: `"${editingPresetKey}" 프리셋을 삭제합니다.`,
    });
    if (!result) return;

    dispatch($setPreset({ key: editingPresetKey, preset: null }));
    if (editingPresetKey === currentPresetKey) dispatch($setCurrent(''));
    setEditingPresetKey('');
  }, [editingPresetKey, currentPresetKey, confirm, dispatch]);

  const handlePresetChange = useCallback(
    (nextPreset) => {
      dispatch($setPreset({ key: editingPresetKey, preset: nextPreset }));
    },
    [dispatch, editingPresetKey],
  );

  return (
    <>
      <ConfigSection>
        <SwitchRow divider primary="사용" name="enabled" />
        <SelectRow
          divider
          primary="전체 적용 테마"
          secondary="모든 채널에서 사용할 프리셋입니다."
          value={currentPresetKey}
          action={$setCurrent}
        >
          <MenuItem value="">없음</MenuItem>
          {Object.keys(theme).map((key) => (
            <MenuItem key={key} value={key}>
              {toChannelLabel(key, channelNames)}
            </MenuItem>
          ))}
        </SelectRow>
        <CustomRow keywords={presetKeywords}>
          <Stack
            direction={mobile ? 'column' : 'row'}
            sx={{ width: '100%', gap: 2 }}
          >
            <Select
              displayEmpty
              // 긴 문구가 옆의 버튼을 밀어내지 않게 줄어들 수 있도록 함
              sx={{ flexGrow: 1, minWidth: 0 }}
              value={editingPresetKey}
              onChange={handleTargetPreset}
            >
              <MenuItem value="">프리셋 선택</MenuItem>
              {Object.keys(theme).map((key) => (
                <MenuItem key={key} value={key}>
                  {toChannelLabel(key, channelNames)}
                </MenuItem>
              ))}
            </Select>
            <ButtonGroup size="large" fullWidth={mobile} sx={{ flexShrink: 0 }}>
              <Tooltip title="추가">
                <span>
                  <Button onClick={handleAdd}>
                    <AddIcon />
                  </Button>
                </span>
              </Tooltip>
              <Tooltip title="이름 수정">
                <span>
                  <Button disabled={!editingPresetKey} onClick={handleRename}>
                    <LabelIcon />
                  </Button>
                </span>
              </Tooltip>
              <Tooltip title="제거">
                <span>
                  <Button disabled={!editingPresetKey} onClick={handleRemove}>
                    <DeleteIcon />
                  </Button>
                </span>
              </Tooltip>
            </ButtonGroup>
          </Stack>
        </CustomRow>
        <CustomRow keywords={presetKeywords}>
          <Box sx={{ width: '100%' }}>
            <Paper variant="outlined">
              <PresetEditor
                groupData={groups}
                defaultPreset={defaultPreset}
                preset={editingPreset}
                disabled={!editingPresetKey}
                onChange={handlePresetChange}
              />
            </Paper>
          </Box>
        </CustomRow>
      </ConfigSection>
      {confirmDialog}
    </>
  );
}

export default memo(ThemeCustomizer);

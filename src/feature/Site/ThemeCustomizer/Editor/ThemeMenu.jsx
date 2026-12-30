import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  Button,
  ButtonBase,
  Divider,
  IconButton,
  Popover,
  Stack,
  TextField,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import StarIcon from '@mui/icons-material/Star';
import StarBorderIcon from '@mui/icons-material/StarBorder';

import { useChannelNames } from 'core/ChannelName';

import ThemeIcon from './ThemeIcon';

const BASE_NAME = '기본 테마';
const ADD = 'add';

function NameForm({ initial, validate, onSubmit, onCancel }) {
  const [name, setName] = useState(initial);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    const message = validate(trimmed);
    if (message) setError(message);
    else onSubmit(trimmed);
  };

  const handleKeyDown = (e) => {
    if (e.key !== 'Escape') return;
    // 목록은 닫지 않고 입력만 취소한다.
    e.stopPropagation();
    onCancel();
  };

  return (
    <Box
      component="form"
      sx={{ px: 1.25, py: 1, bgcolor: 'action.hover' }}
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
    >
      <Stack direction="row" spacing={0.5}>
        <TextField
          autoFocus
          fullWidth
          placeholder="테마 이름"
          value={name}
          error={!!error}
          slotProps={{
            htmlInput: {
              'aria-label': '테마 이름',
              autoComplete: 'off',
              maxLength: 50,
            },
          }}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            setName(e.target.value);
            setError('');
          }}
        />
        <Button type="submit" variant="contained" sx={{ flexShrink: 0 }}>
          확인
        </Button>
        <Button sx={{ flexShrink: 0 }} onClick={onCancel}>
          취소
        </Button>
      </Stack>
      <Box
        sx={{
          mt: 0.5,
          typography: 'caption',
          color: error ? 'error.main' : 'text.secondary',
        }}
      >
        {error || '채널 slug로 지정하면 해당 채널에 항상 적용됩니다.'}
      </Box>
    </Box>
  );
}

NameForm.propTypes = {
  initial: PropTypes.string.isRequired,
  validate: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
};

/**
 * 머리글의 테마 선택. onRequestAdd는 계속해도 되면 true를 반환한다.
 */
export default function ThemeMenu({
  themes,
  target,
  current,
  panelRef,
  onSelect,
  onStar,
  onRequestAdd,
  onAdd,
  onRename,
  onRemove,
}) {
  const channelNames = useChannelNames();
  const [button, setButton] = useState(null);
  const [anchorEl, setAnchorEl] = useState(null);
  // 'add'이거나 이름을 고치는 테마의 id
  const [naming, setNaming] = useState(null);
  // 목록을 닫은 뒤 포커스를 옮길 요소
  const returnRef = useRef(null);

  useEffect(() => {
    if (anchorEl) return;
    returnRef.current?.focus();
    returnRef.current = null;
  }, [anchorEl]);

  const labelOf = (name) =>
    Object.hasOwn(channelNames, name) ? channelNames[name] : name;
  const targetTheme = themes.find(({ id }) => id === target);

  const open = () => {
    setNaming(null);
    setAnchorEl(button);
  };
  const close = (returnTo = button) => {
    returnRef.current = returnTo;
    setAnchorEl(null);
  };

  const validate = (name) => {
    if (!name) return '이름을 입력하세요.';
    if (themes.some((t) => t.name === name && t.id !== naming)) {
      return '같은 이름의 테마가 있습니다.';
    }
    return '';
  };

  const handleSelect = (id) => () => {
    close();
    onSelect(id);
  };

  const handleRequestAdd = async () => {
    close();
    if (!(await onRequestAdd())) return;
    setNaming(ADD);
    setAnchorEl(button);
  };

  const rows = [{ id: '', name: BASE_NAME }, ...themes];

  return (
    <>
      <Button
        ref={setButton}
        color="inherit"
        variant="text"
        aria-haspopup="true"
        aria-expanded={!!anchorEl}
        aria-label="테마 목록"
        title="테마 목록"
        sx={{
          minWidth: 0,
          gap: 0.75,
          fontSize: 14,
          fontWeight: 600,
          textTransform: 'none',
        }}
        onClick={open}
      >
        <ThemeIcon name={targetTheme?.name} />
        <Box component="span" sx={{ minWidth: 0 }}>
          <Box
            sx={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {targetTheme ? labelOf(targetTheme.name) : BASE_NAME}
          </Box>
        </Box>
        <ArrowDropDownIcon sx={{ fontSize: 20, flexShrink: 0 }} />
      </Button>
      <Popover
        disableScrollLock
        open={!!anchorEl}
        anchorEl={anchorEl}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{ paper: { sx: { width: 320, maxHeight: 340, py: 0.5 } } }}
        // 닫을 때 직접 옮긴다.
        disableRestoreFocus
        onClose={() => close()}
      >
        {rows.map(({ id, name }) => {
          if (id && naming === id) {
            return (
              <NameForm
                key={id}
                initial={name}
                validate={validate}
                onSubmit={(next) => {
                  onRename(id, next);
                  setNaming(null);
                }}
                onCancel={() => setNaming(null)}
              />
            );
          }
          const starred = id === current;
          return (
            <Box key={id || 'base'} data-theme-row={name}>
              <Stack
                direction="row"
                sx={{
                  alignItems: 'center',
                  px: 0.5,
                  bgcolor: id === target ? 'action.selected' : undefined,
                  '&:hover': { bgcolor: 'action.hover' },
                }}
              >
                <IconButton
                  size="small"
                  aria-label={`${name} 전체 적용`}
                  aria-pressed={starred}
                  title={starred ? '전체 적용 중' : '전체 적용 테마로 사용'}
                  sx={{ color: starred ? '#f0a500' : 'text.disabled' }}
                  onClick={() => {
                    setNaming(null);
                    onStar(id);
                  }}
                >
                  {starred ? (
                    <StarIcon fontSize="small" />
                  ) : (
                    <StarBorderIcon fontSize="small" />
                  )}
                </IconButton>
                <ButtonBase
                  aria-current={id === target || undefined}
                  sx={{
                    flex: 1,
                    minWidth: 0,
                    justifyContent: 'flex-start',
                    gap: 1,
                    py: 1,
                    px: 0.5,
                    font: 'inherit',
                    fontSize: 14,
                    fontWeight: id === target ? 600 : 400,
                  }}
                  onClick={handleSelect(id)}
                >
                  <ThemeIcon name={id ? name : undefined} />
                  <Box
                    component="span"
                    sx={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {id ? labelOf(name) : name}
                  </Box>
                </ButtonBase>
                {id && (
                  <>
                    <IconButton
                      size="small"
                      aria-label={`${name} 이름 수정`}
                      title="이름 수정"
                      onClick={() => setNaming(id)}
                    >
                      <EditOutlinedIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      aria-label={`${name} 제거`}
                      title="제거"
                      sx={{ '&:hover': { color: 'error.main' } }}
                      onClick={() => {
                        setNaming(null);
                        onRemove(id);
                      }}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </>
                )}
              </Stack>
              {!id && <Divider sx={{ my: 0.5 }} />}
            </Box>
          );
        })}
        {naming === ADD ? (
          <NameForm
            initial=""
            validate={validate}
            onSubmit={(name) => {
              // 엔터로 추가하면 버튼에 키보드 포커스 표시가 남으므로 패널로 옮긴다.
              close(panelRef.current);
              setNaming(null);
              onAdd(name);
            }}
            onCancel={() => setNaming(null)}
          />
        ) : (
          <>
            <Divider sx={{ mt: 0.5 }} />
            <Button
              fullWidth
              variant="text"
              color="info"
              startIcon={<AddIcon />}
              sx={{ justifyContent: 'flex-start', px: 1.75 }}
              onClick={handleRequestAdd}
            >
              테마 추가
            </Button>
          </>
        )}
      </Popover>
    </>
  );
}

ThemeMenu.propTypes = {
  themes: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      name: PropTypes.string.isRequired,
    }),
  ).isRequired,
  target: PropTypes.string.isRequired,
  current: PropTypes.string.isRequired,
  panelRef: PropTypes.object.isRequired,
  onSelect: PropTypes.func.isRequired,
  onStar: PropTypes.func.isRequired,
  onRequestAdd: PropTypes.func.isRequired,
  onAdd: PropTypes.func.isRequired,
  onRename: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
};

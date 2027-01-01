import { useLayoutEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  Button,
  Checkbox,
  Chip,
  FormControlLabel,
  IconButton,
  ListItemButton,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import ChecklistIcon from '@mui/icons-material/Checklist';

import { formatMeta, formatRelative } from '../time';

function ArticleList({
  rows,
  total,
  currentSlot,
  query,
  onQuery,
  selecting,
  selected,
  onToggleSelecting,
  onToggle,
  onToggleAll,
  onRemove,
  onOpen,
  scrollRef,
}) {
  const listRef = useRef(null);

  // 미리보기에서 돌아오면 보던 위치를 되살린다.
  useLayoutEffect(() => {
    listRef.current.scrollTop = scrollRef.current;
  }, [scrollRef]);

  return (
    <Box
      sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 0.75,
          px: 1.5,
          py: 1.25,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <TextField
          size="small"
          fullWidth
          placeholder="제목과 내용 검색"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          slotProps={{ htmlInput: { 'aria-label': '검색' } }}
        />
        {total > 0 && (
          <Tooltip title="여러 개 선택">
            <IconButton
              aria-label="여러 개 선택"
              aria-pressed={selecting}
              sx={{ bgcolor: selecting ? 'action.selected' : undefined }}
              onClick={onToggleSelecting}
            >
              <ChecklistIcon />
            </IconButton>
          </Tooltip>
        )}
      </Box>
      {total > 100 && (
        <Typography variant="caption" sx={{ px: 1.75, py: 0.5 }}>
          100개 이상 저장 시 전체적인 속도 저하가 있을 수 있습니다.
        </Typography>
      )}
      <Box
        ref={listRef}
        sx={{ flex: 1, overflow: 'auto' }}
        onScroll={(e) => {
          scrollRef.current = e.currentTarget.scrollTop;
        }}
      >
        {rows.length === 0 && (
          <Typography
            sx={{ p: 4, textAlign: 'center', color: 'text.secondary' }}
          >
            {total ? '검색 결과가 없습니다.' : '임시 저장한 글이 없습니다.'}
          </Typography>
        )}
        {rows.map(({ slot, title, text, media, savedAt }) => {
          const checked = selected.includes(slot);
          return (
            <ListItemButton
              key={slot}
              divider
              role={selecting ? 'checkbox' : 'button'}
              aria-checked={selecting ? checked : undefined}
              sx={{ alignItems: 'flex-start', gap: 1.25, px: 1.75 }}
              onClick={() => (selecting ? onToggle(slot) : onOpen(slot))}
            >
              {selecting && (
                <Checkbox
                  size="small"
                  sx={{ p: 0.25 }}
                  checked={checked}
                  tabIndex={-1}
                  disableRipple
                />
              )}
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                  <Typography noWrap sx={{ fontWeight: 600 }}>
                    {title}
                  </Typography>
                  {slot === currentSlot && (
                    <Chip size="small" variant="outlined" label="작성 중" />
                  )}
                </Box>
                <Typography variant="body2" noWrap>
                  {text || '글자 없음'}
                </Typography>
                <Typography
                  variant="caption"
                  noWrap
                  component="div"
                  sx={{ color: 'text.secondary' }}
                >
                  {formatMeta(formatRelative(savedAt), media.length)}
                </Typography>
              </Box>
            </ListItemButton>
          );
        })}
      </Box>
      {selecting && (
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            px: 1.75,
            py: 1.25,
            borderTop: 1,
            borderColor: 'divider',
          }}
        >
          <FormControlLabel
            sx={{ mr: 'auto' }}
            label="모두 선택"
            control={
              <Checkbox
                size="small"
                checked={rows.length > 0 && selected.length === rows.length}
                onChange={(e) => onToggleAll(e.target.checked)}
              />
            }
          />
          <Button variant="text" onClick={onToggleSelecting}>
            취소
          </Button>
          <Button
            variant="text"
            color="error"
            disabled={!selected.length}
            onClick={onRemove}
          >
            삭제
          </Button>
        </Box>
      )}
    </Box>
  );
}

ArticleList.propTypes = {
  rows: PropTypes.array.isRequired,
  total: PropTypes.number.isRequired,
  currentSlot: PropTypes.string,
  query: PropTypes.string.isRequired,
  onQuery: PropTypes.func.isRequired,
  selecting: PropTypes.bool.isRequired,
  selected: PropTypes.arrayOf(PropTypes.string).isRequired,
  onToggleSelecting: PropTypes.func.isRequired,
  onToggle: PropTypes.func.isRequired,
  onToggleAll: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
  onOpen: PropTypes.func.isRequired,
  scrollRef: PropTypes.object.isRequired,
};

export default ArticleList;

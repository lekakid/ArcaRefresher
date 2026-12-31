import { memo, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Box, ButtonBase, Checkbox, Input } from '@mui/material';

import ImagePreview from './ImagePreview';

/**
 * 메모 입력칸. Enter를 누르거나 포커스를 잃으면 저장하고 Esc는 취소한다.
 * onDone의 인자는 포커스를 메모 버튼으로 되돌릴지 여부다.
 */
function MemoInput({ url, memo: initialValue, onSave, onDone }) {
  const text = useRef(initialValue);

  // 입력 중에 사라지는 경우(다이얼로그를 닫는 경우 등)에도 저장
  useEffect(
    () => () => onSave(url, initialValue, text.current),
    [url, initialValue, onSave],
  );

  const handleKeyDown = (e) => {
    if (e.key !== 'Enter' && e.key !== 'Escape') return;
    // 다이얼로그는 닫지 않음
    e.stopPropagation();
    // 한글 조합 중의 Enter, Esc는 무시
    if (e.nativeEvent.isComposing) return;
    // 되돌려 받은 포커스의 버튼이 눌리지 않게 함
    e.preventDefault();
    if (e.key === 'Escape') text.current = initialValue;
    onDone(true);
  };

  return (
    <Input
      fullWidth
      autoFocus
      placeholder="메모"
      defaultValue={initialValue}
      inputProps={{
        'aria-label': '메모',
        // 사이트의 입력칸 글자색보다 우선
        style: { color: 'inherit' },
      }}
      // 이미지 위의 어두운 배경에 맞춘 색
      sx={{
        display: 'flex',
        color: '#fff',
        fontSize: 14,
        userSelect: 'text',
        '&::before, &::after, &:hover:not(.Mui-disabled)::before': {
          borderBottomColor: '#fff',
        },
      }}
      onChange={(e) => {
        text.current = e.target.value;
      }}
      onKeyDown={handleKeyDown}
      onBlur={() => onDone(false)}
    />
  );
}

MemoInput.propTypes = {
  url: PropTypes.string.isRequired,
  memo: PropTypes.string.isRequired,
  onSave: PropTypes.func.isRequired,
  onDone: PropTypes.func.isRequired,
};

// 이미지 안쪽 하단에 메모를 겹치는 그라데이션
const captionSx = {
  position: 'absolute',
  left: 0,
  right: 0,
  bottom: 0,
  zIndex: 1,
  background: 'linear-gradient(transparent, #000c)',
  color: '#fff',
  fontSize: 14,
  lineHeight: '20px',
};

function GalleryCard({ item, selected, onToggle, onSave }) {
  const [editing, setEditing] = useState(false);
  const memoButton = useRef(null);
  const restoreFocus = useRef(false);
  const memoText = item.memo ?? '';

  useEffect(() => {
    if (editing || !restoreFocus.current) return;
    restoreFocus.current = false;
    memoButton.current.focus();
  }, [editing]);

  return (
    <Box sx={{ minWidth: 0 }}>
      <Box
        className="gallery-pic"
        data-url={item.url}
        sx={{
          position: 'relative',
          boxShadow: selected
            ? (theme) => `0 0 0 3px ${theme.palette.primary.main}`
            : 'none',
        }}
      >
        <Box
          component="label"
          title={item.url}
          sx={{
            display: 'block',
            position: 'relative',
            aspectRatio: '1',
            m: 0,
            overflow: 'hidden',
            backgroundColor: 'action.hover',
            cursor: 'pointer',
          }}
        >
          <Checkbox
            className="gallery-check"
            checked={selected}
            onChange={() => onToggle(item.url)}
            slotProps={{ input: { 'aria-label': '선택' } }}
            sx={{ position: 'absolute', top: 0, left: 0, zIndex: 1 }}
          />
          <ImagePreview item={item} />
        </Box>
        {editing ? (
          <Box
            className="gallery-edit"
            sx={{ ...captionSx, p: '32px 10px 8px' }}
          >
            <MemoInput
              key={memoText}
              url={item.url}
              memo={memoText}
              onSave={onSave}
              onDone={(restore) => {
                if (restore) restoreFocus.current = true;
                setEditing(false);
              }}
            />
          </Box>
        ) : (
          // 글자 위쪽의 그라데이션은 클릭이 이미지로 통과
          <Box
            className="gallery-cap"
            sx={{ ...captionSx, pt: '28px', pointerEvents: 'none' }}
          >
            <ButtonBase
              ref={memoButton}
              title={memoText || '메모 추가'}
              onClick={() => setEditing(true)}
              sx={{
                display: 'block',
                width: '100%',
                p: '4px 10px 8px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                textAlign: 'left',
                font: 'inherit',
                color: memoText ? 'inherit' : '#fffb',
                cursor: 'text',
                pointerEvents: 'auto',
                '&.Mui-focusVisible': {
                  outline: '2px solid #fff',
                  outlineOffset: -2,
                },
              }}
            >
              {memoText || '메모 추가'}
            </ButtonBase>
          </Box>
        )}
      </Box>
    </Box>
  );
}

GalleryCard.propTypes = {
  item: PropTypes.shape({
    url: PropTypes.string.isRequired,
    memo: PropTypes.string,
    source: PropTypes.string,
  }).isRequired,
  selected: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
};

export default memo(GalleryCard);

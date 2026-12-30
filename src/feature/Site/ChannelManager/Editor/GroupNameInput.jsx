import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Box, IconButton, TextField } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import DoneIcon from '@mui/icons-material/Done';

import { createInputKeyHandler } from 'func/keyboard';

import { outlinedIconSx } from './util';

// 버튼을 누를 때 입력칸의 포커스와 화면 키보드를 유지
const keepFocus = (e) => e.preventDefault();

/**
 * 그룹 이름 입력칸. Enter로 저장하고 Escape로 취소한다.
 * cancelOnOutside면 입력칸 바깥에서 누르기 시작할 때도 취소한다.
 */
function GroupNameInput({
  initialValue,
  height,
  cancelOnOutside,
  withButtons,
  onSubmit,
  onCancel,
}) {
  const rootRef = useRef(null);
  const [text, setText] = useState(initialValue);

  useEffect(() => {
    if (!cancelOnOutside) return undefined;

    // 누른 대상의 동작은 막지 않음. 입력칸 안에서 시작한 드래그는 취소하지 않음
    const handlePointerDown = (e) => {
      if (!e.composedPath().includes(rootRef.current)) onCancel();
    };

    document.addEventListener('pointerdown', handlePointerDown, true);
    return () =>
      document.removeEventListener('pointerdown', handlePointerDown, true);
  }, [cancelOnOutside, onCancel]);

  const handleKeyDown = createInputKeyHandler({
    onSubmit: () => onSubmit(text),
    onCancel,
  });

  return (
    <Box
      ref={rootRef}
      onKeyDown={handleKeyDown}
      sx={{
        flex: 1,
        minWidth: 0,
        display: 'flex',
        alignItems: 'center',
        gap: 0.75,
      }}
    >
      <TextField
        fullWidth
        autoFocus
        placeholder="그룹 이름"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onFocus={(e) => e.target.select()}
        slotProps={{
          htmlInput: { 'aria-label': '그룹 이름' },
          input: { sx: { height } },
        }}
      />
      {withButtons && (
        <>
          <IconButton
            aria-label="이름 저장"
            title="이름 저장"
            onMouseDown={keepFocus}
            sx={outlinedIconSx}
            onClick={() => onSubmit(text)}
          >
            <DoneIcon />
          </IconButton>
          <IconButton
            aria-label="편집 취소"
            title="편집 취소"
            onMouseDown={keepFocus}
            sx={outlinedIconSx}
            onClick={onCancel}
          >
            <CloseIcon />
          </IconButton>
        </>
      )}
    </Box>
  );
}

GroupNameInput.propTypes = {
  initialValue: PropTypes.string.isRequired,
  height: PropTypes.number.isRequired,
  cancelOnOutside: PropTypes.bool,
  withButtons: PropTypes.bool,
  onSubmit: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
};

export default GroupNameInput;

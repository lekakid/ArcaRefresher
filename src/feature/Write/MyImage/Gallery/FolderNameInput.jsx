import { useState } from 'react';
import PropTypes from 'prop-types';
import { Box, IconButton, InputAdornment, TextField } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import DoneIcon from '@mui/icons-material/Done';

import { folderNameRegex } from '../folderName';

// 버튼을 누를 때 입력칸이 포커스를 잃어 취소되지 않게 함
const keepFocus = (e) => e.preventDefault();

/**
 * 폴더 이름 입력칸. Enter나 확인 버튼으로 저장하고,
 * Esc, 취소 버튼, 다른 곳을 누르면 취소한다.
 * onDone, onCancel의 마지막 인자는 포커스를 목록으로 되돌릴지 여부다.
 */
function FolderNameInput({ initialValue, validate, onDone, onCancel }) {
  const [text, setText] = useState(initialValue);

  const isError = validate(text);

  const submit = () => {
    if (!isError) onDone(text, true);
  };

  const handleChange = (e) => {
    if (!folderNameRegex.test(e.target.value)) return;
    setText(e.target.value);
  };

  const handleKeyDown = (e) => {
    // 한글 조합 중의 Enter, Esc는 무시. 다이얼로그에도 전달하지 않는다.
    if (e.nativeEvent.isComposing) {
      e.stopPropagation();
      return;
    }
    if (e.key === 'Escape') {
      // 입력만 취소하고 다이얼로그는 닫지 않음
      e.preventDefault();
      e.stopPropagation();
      onCancel(true);
      return;
    }
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
      // 되돌려 받은 포커스의 버튼이 눌리지 않게 함
      e.preventDefault();
      submit();
    }
  };

  // 한글 조합이 끝나며 생기는 blur도 저장하지 않고 취소만 한다.
  const handleBlur = (e) => {
    if (e.currentTarget.contains(e.relatedTarget)) return;
    // 창이나 탭만 전환한 경우에는 입력을 유지
    if (e.target.getRootNode().activeElement === e.target) return;
    onCancel(false);
  };

  return (
    <Box
      sx={{ flexGrow: 1, minWidth: 0 }}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
    >
      <TextField
        fullWidth
        autoFocus
        value={text}
        error={isError}
        onChange={handleChange}
        onFocus={(e) => e.target.select()}
        slotProps={{
          htmlInput: { 'aria-label': '폴더 이름' },
          input: {
            endAdornment: (
              <InputAdornment position="end">
                <IconButton
                  aria-label="확인"
                  title="확인"
                  disabled={isError}
                  onMouseDown={keepFocus}
                  onClick={submit}
                >
                  <DoneIcon />
                </IconButton>
                <IconButton
                  aria-label="취소"
                  title="취소"
                  onMouseDown={keepFocus}
                  onClick={() => onCancel(true)}
                >
                  <CloseIcon />
                </IconButton>
              </InputAdornment>
            ),
          },
        }}
      />
    </Box>
  );
}

FolderNameInput.propTypes = {
  initialValue: PropTypes.string.isRequired,
  validate: PropTypes.func.isRequired,
  onDone: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
};

export default FolderNameInput;

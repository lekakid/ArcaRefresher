import { useId, useState } from 'react';
import { useSelector } from 'react-redux';
import PropTypes from 'prop-types';
import { Box, Button, Checkbox, TextField, Typography } from '@mui/material';

import { useChannelNames } from 'core/ChannelName';

import { folderNameRegex } from '../folderName';
import info from '../info';

/**
 * 새 폴더 입력 양식. slug가 있으면 현재 채널의 폴더로 만들 수 있다.
 * Esc는 창을 닫지 않고 양식만 취소한다.
 */
function NewFolderForm({ slug, channelName, onSubmit, onCancel }) {
  const { imgList } = useSelector((state) => state[info.id].storage);
  const channelNames = useChannelNames();
  const titleId = useId();
  const descriptionId = useId();

  const exists = !!slug && Object.hasOwn(imgList, slug);
  const [useChannel, setUseChannel] = useState(!!slug && !exists);
  const [text, setText] = useState('');
  // 포커스는 처음 한 번만 정한다.
  const [focusSubmit] = useState(useChannel);

  const locked = useChannel && !exists;
  const name = locked ? slug : text.trim();
  const duplicated = name !== '' && Object.hasOwn(imgList, name);
  // 채널 slug는 입력 규칙과 상관없이 그대로 쓴다.
  const invalid = !locked && !folderNameRegex.test(name);
  const disabled = name === '' || duplicated || invalid;

  let error = '';
  if (duplicated) error = '이미 있는 폴더 이름입니다.';
  else if (invalid) error = '한글, 영문, 숫자만 쓸 수 있습니다.';

  const label =
    slug &&
    ((Object.hasOwn(channelNames, slug) ? channelNames[slug] : channelName) ||
      slug);

  const submit = () => {
    if (!disabled) onSubmit(name);
  };

  const handleKeyDown = (e) => {
    // 한글 조합 중의 Enter, Esc는 무시. 다이얼로그에도 전달하지 않는다.
    if (e.nativeEvent.isComposing) {
      e.stopPropagation();
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onCancel();
      return;
    }
    if (e.key === 'Enter' && e.target.type === 'text') {
      e.preventDefault();
      submit();
    }
  };

  return (
    <Box sx={{ px: 3, py: 1 }} onKeyDown={handleKeyDown}>
      {slug && (
        <Box
          component="label"
          sx={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 1.5,
            m: 0,
            mb: 1.5,
            cursor: exists ? 'default' : 'pointer',
          }}
        >
          <Checkbox
            size="small"
            checked={locked}
            disabled={exists}
            onChange={(e) => setUseChannel(e.target.checked)}
            slotProps={{
              input: {
                'aria-labelledby': titleId,
                'aria-describedby': descriptionId,
              },
            }}
            sx={{ p: 0, pt: 0.25 }}
          />
          <Box sx={{ minWidth: 0 }}>
            <Typography id={titleId}>채널 폴더</Typography>
            <Typography
              id={descriptionId}
              variant="body2"
              color="text.secondary"
            >
              {exists
                ? `${label} 채널 폴더가 이미 있습니다.`
                : '이 채널에서 글을 쓸 때 이 폴더의 자짤이 자동으로 첨부됩니다.'}
            </Typography>
          </Box>
        </Box>
      )}
      <TextField
        fullWidth
        autoFocus={!focusSubmit}
        label="폴더 이름"
        value={locked ? slug : text}
        error={!!error}
        helperText={error}
        onChange={(e) => setText(e.target.value)}
        slotProps={{
          htmlInput: { readOnly: locked },
          formHelperText: { role: 'alert' },
        }}
        sx={{
          mt: 0.5,
          ...(locked && {
            '& .MuiInputBase-root': {
              backgroundColor: 'action.hover',
              color: 'text.secondary',
            },
            '& .MuiOutlinedInput-notchedOutline': { borderStyle: 'dashed' },
          }),
        }}
      />
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 1 }}>
        <Button variant="text" onClick={onCancel}>
          취소
        </Button>
        <Button autoFocus={focusSubmit} disabled={disabled} onClick={submit}>
          만들고 저장
        </Button>
      </Box>
    </Box>
  );
}

NewFolderForm.propTypes = {
  slug: PropTypes.string,
  channelName: PropTypes.string,
  onSubmit: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
};

export default NewFolderForm;

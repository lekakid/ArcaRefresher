import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useDispatch } from 'react-redux';
import {
  Box,
  Chip,
  FormControlLabel,
  Switch,
  TextField,
  Typography,
} from '@mui/material';

import {
  $addChannelsToGroup,
  $removeChannelsFromGroup,
  $updateChannelInfo,
} from '../slice';

/**
 * 입력 중인 값을 로컬에 두었다가 blur, Enter, 입력칸이 사라질 때 한 번만 저장한다.
 * 편집 중이 아니면 저장된 값을 그대로 보여준다.
 */
function useDraft(saved, onSave) {
  const [draft, setDraft] = useState(null);
  const draftRef = useRef(null);
  const commitRef = useRef(null);

  const change = (text) => {
    draftRef.current = text;
    setDraft(text);
  };

  const commit = () => {
    const text = draftRef.current;
    if (text === null) return;
    draftRef.current = null;
    setDraft(null);
    onSave(text);
  };

  useEffect(() => {
    commitRef.current = commit;
  });
  useEffect(() => () => commitRef.current(), []);

  return {
    value: draft ?? saved,
    onChange: change,
    onBlur: commit,
    onKeyDown: (e) => {
      if (e.key === 'Enter' && !e.nativeEvent.isComposing) commit();
    },
  };
}

function ChannelDetail({ id, channel, groupList, mobile }) {
  const dispatch = useDispatch();
  const { memo, groups, best, cut } = channel;

  const update = (changes) => dispatch($updateChannelInfo({ id, changes }));

  const memoDraft = useDraft(memo, (text) => {
    if (text !== memo) update({ memo: text });
  });
  const cutDraft = useDraft(String(cut), (text) => {
    if (Number(text) !== cut) update({ cut: Number(text) });
  });

  const toggleGroup = (name) => {
    const action = groups.includes(name)
      ? $removeChannelsFromGroup
      : $addChannelsToGroup;
    dispatch(action({ ids: [id], name }));
  };

  const label = (text) => (
    <Typography variant="body2" color="text.secondary">
      {text}
    </Typography>
  );

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: `${mobile ? 56 : 72}px minmax(0, 1fr)`,
        gap: 1.5,
        alignItems: 'center',
        pt: 0.5,
        pb: 2,
        pr: 1.75,
        pl: mobile ? 1.75 : 7,
        bgcolor: 'action.hover',
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      {label('메모')}
      <TextField
        fullWidth
        placeholder="메뉴에서 이름 옆에 표시"
        value={memoDraft.value}
        onChange={(e) => memoDraft.onChange(e.target.value)}
        onBlur={memoDraft.onBlur}
        onKeyDown={memoDraft.onKeyDown}
        slotProps={{
          htmlInput: { 'aria-label': '메모' },
          input: { sx: { bgcolor: 'background.paper' } },
        }}
        sx={{ maxWidth: 320 }}
      />
      {label('그룹')}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
        {groupList.map((group) => {
          const pressed = groups.includes(group);
          return (
            <Chip
              key={group}
              variant="outlined"
              label={group}
              aria-pressed={pressed}
              onClick={() => toggleGroup(group)}
              sx={
                pressed
                  ? {
                      color: 'primary.contrastText',
                      borderColor: 'primary.main',
                      '&&': { bgcolor: 'primary.main' },
                      '&&:hover': { bgcolor: 'primary.dark' },
                    }
                  : { '&&': { bgcolor: 'background.paper' } }
              }
            />
          );
        })}
        {groupList.length === 0 && label('아직 그룹이 없습니다.')}
      </Box>
      {label('이동')}
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          columnGap: 2,
          rowGap: 1,
        }}
      >
        <FormControlLabel
          label={<Typography variant="body2">개념글 페이지로</Typography>}
          control={
            <Switch
              checked={best}
              onChange={(e) => update({ best: e.target.checked })}
              slotProps={{ input: { role: 'switch' } }}
            />
          }
          // 스위치의 안쪽 여백만큼 당겨 위 칸들과 왼쪽을 맞춤
          sx={{ ml: -1.5, mr: 0 }}
        />
        <Box
          component="label"
          sx={{ display: 'flex', alignItems: 'center', gap: 1, m: 0 }}
        >
          <Typography variant="body2">추천 컷</Typography>
          <TextField
            value={cutDraft.value}
            onChange={(e) => {
              if (/^[0-9]*$/.test(e.target.value)) {
                cutDraft.onChange(e.target.value);
              }
            }}
            onBlur={cutDraft.onBlur}
            onKeyDown={cutDraft.onKeyDown}
            slotProps={{
              htmlInput: {
                inputMode: 'numeric',
                style: { textAlign: 'right' },
              },
              input: { sx: { bgcolor: 'background.paper' } },
            }}
            sx={{ width: 80 }}
          />
        </Box>
      </Box>
    </Box>
  );
}

ChannelDetail.propTypes = {
  id: PropTypes.string.isRequired,
  channel: PropTypes.shape({
    memo: PropTypes.string.isRequired,
    groups: PropTypes.arrayOf(PropTypes.string).isRequired,
    best: PropTypes.bool.isRequired,
    cut: PropTypes.number.isRequired,
  }).isRequired,
  groupList: PropTypes.arrayOf(PropTypes.string).isRequired,
  mobile: PropTypes.bool.isRequired,
};

export default ChannelDetail;

import { useId, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  TextField,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

import { AuthorTag, ColorPalette } from 'components';
import { ArcaUser } from 'func/user';

import { collapseColons } from './cleanText';
import info from './info';
import { $setMemo, setInputUser } from './slice';

const WARNINGS = {
  [ArcaUser.TYPE_FIXED]:
    '닉네임을 바꾸면 메모가 따라가지 않으며, 같은 닉네임을 쓰는 다른 이용자에게 표시될 수 있습니다.',
  [ArcaUser.TYPE_HALF]:
    '고정닉으로 바꾸면 메모가 따라가지 않으며, 반고닉으로 돌아오면 다시 표시됩니다.',
};

const noteSx = { fontSize: 12.5, lineHeight: 1.5, color: 'text.secondary' };

const EMPTY_FORM = {
  source: null,
  user: null,
  saved: false,
  initialMsg: '',
  initialColor: '',
  msg: '',
  color: '',
};

// 창을 열 때의 저장값을 기준값으로 잡는다.
function openForm(user, userMemo) {
  const msg = userMemo?.msg ?? '';
  const color = userMemo?.color ?? '';
  return {
    source: user,
    user,
    saved: !!(msg || color),
    initialMsg: msg,
    initialColor: color,
    msg,
    color,
  };
}

function MemoInput() {
  const dispatch = useDispatch();
  const titleId = useId();
  const { memo, variant } = useSelector((state) => state[info.id].storage);
  const inputUser = useSelector((state) => state[info.id].inputUser);
  const [form, setForm] = useState(EMPTY_FORM);

  // 닫히는 동안 내용이 바뀌지 않도록 이용자가 새로 들어올 때만 다시 채운다.
  if (inputUser !== form.source) {
    setForm(
      inputUser
        ? openForm(inputUser, memo[inputUser.id])
        : { ...form, source: null },
    );
  }

  const { user, saved, msg, color } = form;
  const dirty =
    msg !== form.initialMsg ||
    color.toLowerCase() !== form.initialColor.toLowerCase();

  const close = () => dispatch(setInputUser(null));

  const store = (next) => {
    // 닫히는 동안 누른 버튼은 무시한다.
    if (!inputUser) return;

    dispatch($setMemo({ user: user.id, memo: next }));
    close();
  };

  const handleSave = () => store({ ...memo[user.id], msg, color });

  const handleDelete = () => store({ msg: '', color: '' });

  const handleKeyDown = (e) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;

    e.preventDefault();
    if (dirty) handleSave();
  };

  const handleDialogClose = (_e, reason) => {
    if (reason === 'backdropClick' && dirty) return;
    close();
  };

  return (
    <Dialog
      open={!!inputUser}
      onClose={handleDialogClose}
      maxWidth={false}
      aria-labelledby={titleId}
      slotProps={{ paper: { sx: { width: 322 } } }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          p: '12px 12px 12px 24px',
        }}
      >
        <span id={titleId}>{saved ? '메모 수정' : '메모 작성'}</span>
        <IconButton aria-label="닫기" onClick={close}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent sx={{ p: '0 24px 16px' }}>
        <Box
          sx={{
            p: '10px 14px',
            mb: '18px',
            borderRadius: '4px',
            backgroundColor: 'action.hover',
            overflowWrap: 'anywhere',
          }}
        >
          <span
            style={{
              color: color || undefined,
              fontSize: '.83rem',
              fontWeight: color ? 'bold' : undefined,
            }}
          >
            <span style={{ marginRight: '.2rem' }}>{user?.nick}</span>
            <span
              style={{ color: 'var(--color-user-icon-fixed)' }}
              className={`${user?.type === ArcaUser.TYPE_FIXED ? 'bi-check-circle-fill' : ''} 
              ${user?.type === ArcaUser.TYPE_HALF ? 'bi-person-fill' : ''}`}
            />
            {variant !== 'none' && (
              <AuthorTag variant={variant}>{msg}</AuthorTag>
            )}
          </span>
        </Box>
        <TextField
          autoFocus
          fullWidth
          size="small"
          label="메모"
          value={msg}
          onChange={(e) =>
            setForm({ ...form, msg: collapseColons(e.target.value) })
          }
          onKeyDown={handleKeyDown}
          sx={{ display: 'flex', mb: '18px' }}
        />
        <Box sx={{ mb: '14px' }}>
          <ColorPalette
            color={color}
            onChange={(next) => setForm((prev) => ({ ...prev, color: next }))}
          />
        </Box>
        {WARNINGS[user?.type] && (
          <Typography sx={noteSx}>{WARNINGS[user.type]}</Typography>
        )}
        {variant === 'none' && (
          <Typography sx={noteSx}>
            메모 모양이 &apos;없음&apos;이라 사이트에는 색상만 표시됩니다.
          </Typography>
        )}
      </DialogContent>
      <DialogActions disableSpacing sx={{ gap: 1, p: '8px 16px 16px' }}>
        {saved && (
          <Button variant="text" color="error" onClick={handleDelete}>
            삭제
          </Button>
        )}
        <Box sx={{ flex: 1 }} />
        <Button variant="outlined" onClick={close}>
          취소
        </Button>
        <Button variant="contained" disabled={!dirty} onClick={handleSave}>
          저장
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default MemoInput;

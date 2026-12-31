import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from '@mui/material';

import { blockNotices } from 'components/Notice';
import { ConfigSection, SwitchRow } from 'core/ConfigMenu/components';

import info from '../info';
import { $set, closeDialog } from '../slice';
import NoticeHistory from './NoticeHistory';

const setReceive = (value) => $set({ key: 'receive', value });

export default function AnnouncementDialog() {
  const dispatch = useDispatch();
  const open = useSelector((state) => state[info.id].dialogOpen);
  const receive = useSelector(
    (state) => state[info.id].storage.receive === true,
  );
  // 다시 시도할 때 내역을 새로 마운트한다
  const [attempt, setAttempt] = useState(0);

  // 알림 카드가 창을 가리지 않게 한다
  useEffect(() => {
    if (!open) return undefined;
    return blockNotices();
  }, [open]);

  const handleClose = useCallback(() => {
    dispatch(closeDialog());
  }, [dispatch]);

  const handleRetry = useCallback(() => {
    setAttempt((count) => count + 1);
  }, []);

  return (
    <Dialog
      fullWidth
      maxWidth="sm"
      // 설정 창 위에 띄운다
      sx={{ zIndex: (theme) => theme.zIndex.modal + 1 }}
      open={open}
      onClose={handleClose}
    >
      <DialogTitle>공지사항</DialogTitle>
      <DialogContent
        dividers
        sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}
      >
        <ConfigSection>
          <SwitchRow
            primary="새 공지 알림"
            secondary="새 공지가 올라오면 화면 아래에 알립니다. 끄면 새 공지를 자동으로 확인하지 않습니다."
            value={receive}
            action={setReceive}
          />
        </ConfigSection>
        <Typography variant="subtitle2" sx={{ mt: 1 }}>
          공지 내역
        </Typography>
        <NoticeHistory key={attempt} open={open} onRetry={handleRetry} />
      </DialogContent>
      <DialogActions>
        <Button variant="contained" onClick={handleClose}>
          닫기
        </Button>
      </DialogActions>
    </Dialog>
  );
}

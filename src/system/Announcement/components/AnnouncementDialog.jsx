import { useCallback, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Dialog } from '@mui/material';

import { blockNotices } from 'components/Notice';

import info from '../info';
import { closeDialog } from '../slice';
import NoticeDialogBody from './NoticeDialogBody';

export default function AnnouncementDialog() {
  const dispatch = useDispatch();
  const open = useSelector((state) => state[info.id].dialogOpen);
  const dialogKey = useSelector((state) => state[info.id].dialogKey);

  // 알림 카드가 창을 가리지 않게 한다
  useEffect(() => {
    if (!open) return undefined;
    return blockNotices();
  }, [open]);

  const handleClose = useCallback(() => {
    dispatch(closeDialog());
  }, [dispatch]);

  return (
    <Dialog
      fullWidth
      maxWidth="sm"
      // 설정 창 위에 띄운다
      sx={{ zIndex: (theme) => theme.zIndex.modal + 1 }}
      slotProps={{
        paper: { sx: { maxHeight: 'min(760px, calc(100% - 64px))' } },
      }}
      open={open}
      onClose={handleClose}
    >
      {/* 열 때마다 새로 만들어 지정한 공지나 목록부터 보인다 */}
      <NoticeDialogBody key={dialogKey} onClose={handleClose} />
    </Dialog>
  );
}

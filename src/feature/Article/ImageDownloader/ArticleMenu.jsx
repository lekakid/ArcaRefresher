import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Button } from '@mui/material';
import GetAppIcon from '@mui/icons-material/GetApp';

import { selectDownloadBusy, setOpen } from './slice';
import info from './info';

export default function ArticleMenu() {
  const dispatch = useDispatch();
  const open = useSelector((state) => state[info.id].open);
  const busy = useSelector(selectDownloadBusy);
  const { enabled } = useSelector((state) => state[info.id].storage);

  const handleOpen = useCallback(() => {
    dispatch(setOpen(true));
  }, [dispatch]);

  if (!enabled) return null;
  return (
    <Button
      size="small"
      variant="text"
      startIcon={<GetAppIcon />}
      onClick={handleOpen}
      disabled={open || busy}
    >
      이미지 다운로더
    </Button>
  );
}

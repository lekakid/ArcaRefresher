import { useDispatch, useSelector } from 'react-redux';
import { Button } from '@mui/material';
import GetAppIcon from '@mui/icons-material/GetApp';

import {
  selectCopying,
  selectDownloadBusy,
  selectSaving,
  setOpen,
} from '../slice';
import info from '../info';

export default function OpenButton() {
  const dispatch = useDispatch();
  const open = useSelector((state) => state[info.id].open);
  const busy = useSelector(selectDownloadBusy);
  const saving = useSelector(selectSaving);
  const copying = useSelector(selectCopying);

  return (
    <Button
      sx={{
        borderColor: 'var(--color-border-outer)',
        color: 'var(--color-text-color)',
        whiteSpace: 'nowrap',
      }}
      size="small"
      startIcon={<GetAppIcon />}
      disabled={open || busy || saving || copying}
      onClick={() => dispatch(setOpen(true))}
    >
      리프레셔 다운로더
    </Button>
  );
}

import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import { Button, useMediaQuery } from '@mui/material';
import FileDownloadIcon from '@mui/icons-material/FileDownloadOutlined';

import {
  selectCopying,
  selectDownloadBusy,
  selectSaving,
  setOpen,
} from '../slice';
import info from '../info';
import { MOBILE_QUERY } from './mobileQuery';

// 게시물 주소와 같은 줄에 들어가는 크기
const compactStyles = {
  minWidth: 0,
  padding: '1px 8px 1px 6px',
  fontSize: 12.5,
  lineHeight: '20px',
  '& .MuiButton-startIcon': {
    marginLeft: 0,
    marginRight: '4px',
    '& > svg': {
      fontSize: 16,
    },
  },
};

const normalStyles = {
  [MOBILE_QUERY]: {
    paddingInline: '6px',
  },
};

export default function OpenButton({ compact = false }) {
  const dispatch = useDispatch();
  const mobile = useMediaQuery(MOBILE_QUERY);
  const open = useSelector((state) => state[info.id].open);
  const busy = useSelector(selectDownloadBusy);
  const saving = useSelector(selectSaving);
  const copying = useSelector(selectCopying);

  const disabled = open || busy || saving || copying;

  return (
    <Button
      sx={{
        borderColor: 'var(--color-bd-outer)',
        borderRadius: '3px',
        color: 'var(--color-text)',
        fontFamily: 'inherit',
        fontWeight: 400,
        whiteSpace: 'nowrap',
        '&:hover': {
          borderColor: 'var(--color-bd-outer)',
          backgroundColor: 'var(--color-bg-focus)',
        },
        ...(compact ? compactStyles : normalStyles),
      }}
      size="small"
      startIcon={<FileDownloadIcon />}
      disabled={disabled}
      onClick={() => dispatch(setOpen(true))}
    >
      {mobile ? '이미지 저장' : '이미지 다운로드'}
    </Button>
  );
}

OpenButton.propTypes = {
  compact: PropTypes.bool,
};

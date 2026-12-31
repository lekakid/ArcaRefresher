import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import { Button, Tooltip } from '@mui/material';
import GetAppIcon from '@mui/icons-material/GetApp';
import ImageIcon from '@mui/icons-material/Image';

import {
  selectCopying,
  selectDownloadBusy,
  selectSaving,
  setOpen,
} from '../slice';
import info from '../info';

const LABEL = '리프레셔 다운로더';

export default function OpenButton({ compact = false }) {
  const dispatch = useDispatch();
  const open = useSelector((state) => state[info.id].open);
  const busy = useSelector(selectDownloadBusy);
  const saving = useSelector(selectSaving);
  const copying = useSelector(selectCopying);

  const disabled = open || busy || saving || copying;
  const handleClick = () => dispatch(setOpen(true));

  if (compact) {
    return (
      <Tooltip title={LABEL} disableInteractive>
        {/* 비활성화된 버튼은 마우스 이벤트가 없어 span으로 감싼다. */}
        <span style={{ display: 'block' }}>
          <Button
            sx={{
              flexDirection: 'column',
              minWidth: 0,
              height: 36,
              padding: '0 4px',
              color: 'var(--color-text-color)',
              fontSize: 10,
              lineHeight: '12px',
              whiteSpace: 'nowrap',
            }}
            size="small"
            variant="text"
            aria-label={LABEL}
            disabled={disabled}
            onClick={handleClick}
          >
            <ImageIcon sx={{ fontSize: 20 }} />
            다운로더
          </Button>
        </span>
      </Tooltip>
    );
  }

  return (
    <Button
      sx={{
        borderColor: 'var(--color-border-outer)',
        color: 'var(--color-text-color)',
        whiteSpace: 'nowrap',
      }}
      size="small"
      startIcon={<GetAppIcon />}
      disabled={disabled}
      onClick={handleClick}
    >
      {LABEL}
    </Button>
  );
}

OpenButton.propTypes = {
  compact: PropTypes.bool,
};

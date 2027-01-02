import { useState } from 'react';
import PropTypes from 'prop-types';
import { Box, Collapse, Divider } from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DeleteIcon from '@mui/icons-material/Delete';
import DriveFileMoveIcon from '@mui/icons-material/DriveFileMove';

import {
  ActionButton,
  SelectAllButton,
  SelectionBar as ImageSelectionBar,
} from 'components';

/**
 * 선택한 자짤의 개수와 이동, 복사, 삭제 버튼
 */
function SelectionBar({
  mobile,
  count,
  onMove,
  onCopy,
  onRemove,
  onSelectAll,
  onClear,
}) {
  const selecting = count > 0;
  // 사라지는 동안 0개로 보이지 않게 마지막 개수를 유지
  const [shownCount, setShownCount] = useState(count);
  if (selecting && count !== shownCount) setShownCount(count);

  return (
    <ImageSelectionBar
      mobile={mobile}
      label={shownCount > 0 && `${shownCount}개 선택`}
      showLabel={selecting}
    >
      <Collapse
        orientation="horizontal"
        in={selecting}
        timeout={200}
        sx={{
          '@media (prefers-reduced-motion: reduce)': {
            transition: 'none !important',
          },
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <ActionButton
            label="이동"
            icon={<DriveFileMoveIcon />}
            onClick={onMove}
          />
          <ActionButton
            label="복사"
            icon={<ContentCopyIcon />}
            onClick={onCopy}
          />
          <ActionButton
            label="삭제"
            icon={<DeleteIcon />}
            color="error"
            onClick={onRemove}
          />
          <Divider
            orientation="vertical"
            flexItem
            sx={{
              m: 0.5,
              '@media (max-width: 359.95px)': { mx: '2px' },
            }}
          />
        </Box>
      </Collapse>
      <SelectAllButton
        clear={selecting}
        clearLabel="전체 해제"
        onSelectAll={onSelectAll}
        onClear={onClear}
      />
    </ImageSelectionBar>
  );
}

SelectionBar.propTypes = {
  mobile: PropTypes.bool.isRequired,
  count: PropTypes.number.isRequired,
  onMove: PropTypes.func.isRequired,
  onCopy: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
  onSelectAll: PropTypes.func.isRequired,
  onClear: PropTypes.func.isRequired,
};

export default SelectionBar;

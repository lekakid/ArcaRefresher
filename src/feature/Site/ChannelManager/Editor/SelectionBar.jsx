import { useState } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import RemoveIcon from '@mui/icons-material/Remove';

import { accentColor, tintColor } from './util';

/** 채널을 선택했을 때 검색 줄 자리에 보이는 일괄 작업 줄 */
function SelectionBar({
  checkbox,
  count,
  mobile,
  groupList,
  removeLabel,
  onAdd,
  onRemove,
  onClear,
}) {
  const [anchorEl, setAnchorEl] = useState(null);

  // 모바일에서는 두 버튼을 둘째 줄에 같은 너비로 둠
  const buttonSx = {
    bgcolor: 'background.paper',
    borderColor: 'currentColor',
    whiteSpace: 'nowrap',
    ...(mobile && { order: 2, flex: '1 1 0', height: 40, px: 0.75 }),
    '&:hover': { bgcolor: 'background.paper', filter: 'brightness(0.95)' },
  };

  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: mobile ? 'wrap' : 'nowrap',
        alignItems: 'center',
        gap: 1,
        px: 0.75,
        py: 1,
        minHeight: 57,
        flexShrink: 0,
        borderBottom: 1,
        borderColor: 'divider',
        bgcolor: tintColor,
      }}
    >
      {checkbox}
      <Typography
        variant="subtitle2"
        sx={{ flex: mobile ? '1 0 calc(100% - 116px)' : 1 }}
      >
        {`${count}개 선택`}
      </Typography>
      <Button
        startIcon={<AddIcon />}
        color="primary"
        disabled={groupList.length === 0}
        aria-haspopup="menu"
        onClick={(e) => setAnchorEl(e.currentTarget)}
        sx={{ ...buttonSx, color: accentColor }}
      >
        그룹에 추가
      </Button>
      {removeLabel && (
        <Button
          startIcon={<RemoveIcon />}
          color="error"
          onClick={onRemove}
          sx={buttonSx}
        >
          {removeLabel}
        </Button>
      )}
      <IconButton
        aria-label="선택 해제"
        title="선택 해제"
        onClick={onClear}
        sx={{ order: mobile ? 1 : 0 }}
      >
        <CloseIcon />
      </IconButton>
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
      >
        {groupList.map((group) => (
          <MenuItem
            key={group}
            onClick={() => {
              setAnchorEl(null);
              onAdd(group);
            }}
          >
            {group}
          </MenuItem>
        ))}
      </Menu>
    </Box>
  );
}

SelectionBar.propTypes = {
  checkbox: PropTypes.node.isRequired,
  count: PropTypes.number.isRequired,
  mobile: PropTypes.bool.isRequired,
  groupList: PropTypes.arrayOf(PropTypes.string).isRequired,
  removeLabel: PropTypes.string,
  onAdd: PropTypes.func.isRequired,
  onRemove: PropTypes.func.isRequired,
  onClear: PropTypes.func.isRequired,
};

export default SelectionBar;

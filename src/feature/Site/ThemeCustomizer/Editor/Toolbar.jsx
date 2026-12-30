import { useState } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  FormControlLabel,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Switch,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import AdsClickIcon from '@mui/icons-material/AdsClick';
import CloseIcon from '@mui/icons-material/Close';
import ContrastIcon from '@mui/icons-material/Contrast';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';

import { POSITIONS } from './icons';

const toggleSx = { width: 38, height: 30 };

export default function Toolbar({
  picking,
  mode,
  single,
  singleDisabled,
  position,
  showPosition,
  onPicking,
  onMode,
  onSingle,
  onPosition,
}) {
  const [anchorEl, setAnchorEl] = useState(null);
  const PositionIcon = POSITIONS.find(({ value }) => value === position).Icon;
  const pickLabel = picking ? '요소 선택 취소' : '요소 선택';

  return (
    <Stack
      direction="row"
      sx={{
        alignItems: 'center',
        gap: 1,
        px: 1.25,
        py: 0.625,
        borderBottom: 1,
        borderColor: 'divider',
        bgcolor: 'action.hover',
        flexShrink: 0,
      }}
    >
      <IconButton
        size="small"
        aria-label={pickLabel}
        aria-pressed={picking}
        title={
          picking ? '선택을 취소하고 전체 색상 보기' : '화면에서 요소 선택'
        }
        color={picking ? 'info' : 'default'}
        sx={{
          borderRadius: 1,
          bgcolor: picking ? 'action.selected' : undefined,
        }}
        onClick={() => onPicking(!picking)}
      >
        {picking ? (
          <CloseIcon fontSize="small" />
        ) : (
          <AdsClickIcon fontSize="small" />
        )}
      </IconButton>
      <ToggleButtonGroup
        exclusive
        size="small"
        aria-label="편집할 색상"
        value={mode}
        sx={{ bgcolor: 'background.paper' }}
        onChange={(_, value) => value && onMode(value)}
      >
        {single ? (
          <ToggleButton
            value="light"
            aria-label="단일 테마"
            title="라이트와 다크에서 같은 색상 사용"
            sx={{ ...toggleSx, width: 76 }}
          >
            <ContrastIcon fontSize="small" />
          </ToggleButton>
        ) : (
          [
            <ToggleButton
              key="light"
              value="light"
              aria-label="라이트"
              title="라이트 색상 편집"
              sx={toggleSx}
            >
              <LightModeIcon fontSize="small" />
            </ToggleButton>,
            <ToggleButton
              key="dark"
              value="dark"
              aria-label="다크"
              title="다크 색상 편집"
              sx={toggleSx}
            >
              <DarkModeIcon fontSize="small" />
            </ToggleButton>,
          ]
        )}
      </ToggleButtonGroup>
      <FormControlLabel
        label="단일 테마 사용"
        title="사이트가 다크 테마여도 라이트 색상으로 표시합니다."
        disabled={singleDisabled}
        sx={{
          m: 0,
          whiteSpace: 'nowrap',
          '& .MuiFormControlLabel-label': { fontSize: 13 },
        }}
        control={
          <Switch
            size="small"
            color="info"
            checked={single}
            onChange={(e) => onSingle(e.target.checked)}
          />
        }
      />
      <Box sx={{ flex: 1 }} />
      {showPosition && (
        <>
          <IconButton
            size="small"
            aria-label="패널 위치"
            title="패널 위치"
            aria-haspopup="menu"
            aria-expanded={!!anchorEl}
            sx={{ borderRadius: 1 }}
            onClick={(e) => setAnchorEl(e.currentTarget)}
          >
            <PositionIcon fontSize="small" />
          </IconButton>
          <Menu
            disableScrollLock
            open={!!anchorEl}
            anchorEl={anchorEl}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
            onClose={() => setAnchorEl(null)}
          >
            {POSITIONS.map(({ value, label, Icon }) => (
              <MenuItem
                key={value}
                role="menuitemradio"
                aria-checked={value === position}
                selected={value === position}
                onClick={() => {
                  setAnchorEl(null);
                  onPosition(value);
                }}
              >
                <ListItemIcon>
                  <Icon fontSize="small" />
                </ListItemIcon>
                <ListItemText>{label}</ListItemText>
              </MenuItem>
            ))}
          </Menu>
        </>
      )}
    </Stack>
  );
}

Toolbar.propTypes = {
  picking: PropTypes.bool.isRequired,
  mode: PropTypes.oneOf(['light', 'dark']).isRequired,
  single: PropTypes.bool.isRequired,
  singleDisabled: PropTypes.bool.isRequired,
  position: PropTypes.oneOf(['float', 'left', 'right', 'bottom']).isRequired,
  showPosition: PropTypes.bool.isRequired,
  onPicking: PropTypes.func.isRequired,
  onMode: PropTypes.func.isRequired,
  onSingle: PropTypes.func.isRequired,
  onPosition: PropTypes.func.isRequired,
};

import { memo } from 'react';
import PropTypes from 'prop-types';
import { Box, Button, Stack } from '@mui/material';

import { ColorPickerButton } from 'components';

const textSx = {
  typography: 'caption',
  color: 'text.secondary',
  overflowWrap: 'anywhere',
};

function ColorRow({
  colorKey,
  primary,
  secondary,
  color,
  defaultColor,
  edited,
  disabled,
  onChange,
}) {
  return (
    <Stack
      direction="row"
      data-color={colorKey}
      sx={{ alignItems: 'center', gap: 1, px: 1.25, py: 0.25, minWidth: 0 }}
    >
      <Box sx={{ flexShrink: 0, opacity: disabled ? 0.4 : 1 }}>
        <ColorPickerButton
          alpha
          disabled={disabled}
          color={color}
          defaultColor={defaultColor}
          onChange={(next) => onChange(colorKey, next)}
        />
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ fontSize: 14, overflowWrap: 'anywhere' }}>{primary}</Box>
        {secondary && <Box sx={textSx}>{secondary}</Box>}
      </Box>
      {edited && (
        <Button
          size="small"
          variant="text"
          color="info"
          sx={{ minWidth: 0, flexShrink: 0 }}
          onClick={() => onChange(colorKey, defaultColor)}
        >
          초기화
        </Button>
      )}
    </Stack>
  );
}

ColorRow.propTypes = {
  colorKey: PropTypes.string.isRequired,
  primary: PropTypes.string.isRequired,
  secondary: PropTypes.string,
  color: PropTypes.string,
  defaultColor: PropTypes.string,
  edited: PropTypes.bool.isRequired,
  disabled: PropTypes.bool.isRequired,
  onChange: PropTypes.func.isRequired,
};

export default memo(ColorRow);

/** 변수를 쓰지 않아 바꿀 수 없는 색 */
export function LockedRow({ role, color }) {
  return (
    <Stack
      direction="row"
      sx={{ alignItems: 'center', gap: 1, px: 1.25, py: 0.25 }}
    >
      <Box
        sx={{
          width: 32,
          height: 32,
          m: 0.5,
          flexShrink: 0,
          borderRadius: 1,
          border: 1,
          borderColor: 'divider',
          opacity: 0.6,
        }}
        style={{ backgroundColor: color }}
      />
      <Box>
        <Box sx={{ fontSize: 14 }}>{role}</Box>
        <Box sx={textSx}>변경할 수 없는 색</Box>
      </Box>
    </Stack>
  );
}

LockedRow.propTypes = {
  role: PropTypes.string.isRequired,
  color: PropTypes.string.isRequired,
};

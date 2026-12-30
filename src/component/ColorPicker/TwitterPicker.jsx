import { useState } from 'react';
import PropTypes from 'prop-types';
import { Box, ButtonBase, InputBase, Paper, Stack } from '@mui/material';
import FormatColorResetIcon from '@mui/icons-material/FormatColorReset';

import { hexToHsva, hsvaToHex } from 'func/color';

const HEX = /^([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/;

const DEFAULT_COLORS = [
  '#FF6900',
  '#FCB900',
  '#7BDCB5',
  '#00D084',
  '#8ED1FC',
  '#0693E3',
  '#ABB8C3',
  '#EB144C',
  '#F78DA7',
  '#9900EF',
];

const buttonSx = {
  width: 30,
  height: 30,
  borderRadius: '4px',
  '&.Mui-focusVisible': {
    outline: '2px solid',
    outlineOffset: 2,
  },
};

function TwitterPicker({ color, colors = DEFAULT_COLORS, onChange }) {
  // 입력하는 동안에는 입력한 글자를 그대로 보여 준다.
  const [draft, setDraft] = useState(null);

  const handleSwatch = (value) => () => {
    setDraft(null);
    onChange?.(hsvaToHex(hexToHsva(value)));
  };

  const handleReset = () => {
    setDraft(null);
    onChange?.('');
  };

  const handleInput = (e) => {
    setDraft(e.target.value);

    const hex = e.target.value.trim().replace(/^#/, '');
    if (hex === '') onChange?.('');
    else if (HEX.test(hex)) onChange?.(`#${hex}`);
  };

  return (
    <Paper>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px',
          width: 274,
          p: '8px',
        }}
      >
        {colors.map((value) => (
          <ButtonBase
            key={value}
            disableRipple
            title={value}
            aria-label={value}
            onClick={handleSwatch(value)}
            sx={{ ...buttonSx, backgroundColor: value }}
          />
        ))}
        <Paper
          variant="outlined"
          sx={{
            height: 30,
            borderRadius: 1,
            flex: 1,
            overflow: 'hidden',
          }}
        >
          <Stack direction="row" sx={{ height: '100%', alignItems: 'center' }}>
            <Box
              sx={{
                minWidth: 30,
                height: '100%',
                bgcolor: 'divider',
                color: 'action.active',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              #
            </Box>
            <InputBase
              value={draft ?? color?.replace('#', '') ?? ''}
              onChange={handleInput}
              onBlur={() => setDraft(null)}
              slotProps={{
                input: {
                  'aria-label': 'HEX 색상 값',
                  spellCheck: false,
                  // 사이트의 input:focus 스타일이 덮어쓰지 않게 인라인으로 지정한다.
                  style: { color: '#666', background: 'transparent' },
                },
              }}
              sx={{
                flex: 1,
                minWidth: 0,
                font: 'inherit',
                fontSize: 14,
                letterSpacing: 'inherit',
                '& .MuiInputBase-input': {
                  boxSizing: 'border-box',
                  height: 'auto',
                  p: '2px 3px 2px 8px',
                },
              }}
            />
          </Stack>
        </Paper>
        <ButtonBase
          disableRipple
          title="색상 초기화"
          aria-label="색상 초기화"
          onClick={handleReset}
          sx={{ ...buttonSx, border: 1, borderColor: 'divider' }}
        >
          <FormatColorResetIcon fontSize="small" />
        </ButtonBase>
      </Box>
    </Paper>
  );
}

TwitterPicker.propTypes = {
  color: PropTypes.string,
  colors: PropTypes.array,
  onChange: PropTypes.func,
};

export default TwitterPicker;

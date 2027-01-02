import PropTypes from 'prop-types';
import { Box, ButtonBase, Paper } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import FormatColorResetIcon from '@mui/icons-material/FormatColorReset';
import PaletteIcon from '@mui/icons-material/Palette';

import { hexToHsva, hsvaToHex, hsvaToHsl } from 'func/color';

import ColorInput from './ColorInput';

const DEFAULT_COLORS = [
  '#EB144C',
  '#FF6900',
  '#FCB900',
  '#8BD346',
  '#00D084',
  '#7BDCB5',
  '#8ED1FC',
  '#0693E3',
  '#9900EF',
  '#E040C8',
  '#F78DA7',
  '#ABB8C3',
];

const RAINBOW = 'conic-gradient(#f33, #fb0, #3c3, #0bf, #63f, #f3b, #f33)';

// 표기가 달라도 같은 색이면 같은 문자열이 된다. 해석할 수 없는 값은 그대로 둔다.
const normalize = (color) => {
  const hsva = hexToHsva(color);
  return hsva ? hsvaToHex(hsva, { alpha: true }) : (color ?? '');
};

// 선택 표시는 box-shadow라서 포커스 표시를 그 바깥에 둔다.
const cellSx = (selected) => (theme) => ({
  width: '100%',
  minWidth: 0,
  aspectRatio: '1',
  borderRadius: '4px',
  boxShadow: selected
    ? `0 0 0 2px ${theme.palette.background.paper}, 0 0 0 4px ${theme.palette.primary.main}`
    : 'none',
  '& .MuiSvgIcon-root': { fontSize: 18 },
  '&.Mui-focusVisible': {
    outline: `2px solid ${theme.palette.primary.main}`,
    outlineOffset: selected ? 5 : 2,
  },
});

const customSx = (selected) => [
  cellSx(selected),
  (theme) => {
    const fill = `var(--fill, ${theme.palette.background.paper})`;
    return {
      border: '3px solid transparent',
      background: `linear-gradient(${fill}, ${fill}) padding-box, ${RAINBOW} border-box`,
      color: theme.palette.text.primary,
    };
  },
];

function ColorPalette({ color, colors = DEFAULT_COLORS, onChange }) {
  const samples = colors.map(normalize);
  const current = normalize(color);

  const renderCustom = ({ ref, disabled, color: shown, onClick }) => {
    const value = normalize(shown);
    const selected = value !== '' && !samples.includes(value);
    const hsva = selected ? hexToHsva(value) : null;
    // CSS가 모르는 값을 변수에 넣으면 무지개 테두리까지 사라진다.
    const fill = selected && CSS.supports('color', value) ? value : null;
    let iconColor;
    if (hsva) iconColor = hsvaToHsl(hsva).l > 65 ? '#000' : '#fff';

    return (
      <ButtonBase
        ref={ref}
        disabled={disabled}
        disableRipple
        title="직접 선택"
        aria-label="직접 선택"
        aria-pressed={selected}
        onClick={onClick}
        sx={customSx(selected)}
        // sx로 넣으면 드래그하는 동안 색마다 CSS 클래스가 새로 생긴다.
        style={{ '--fill': fill ?? undefined, color: iconColor }}
      >
        <PaletteIcon />
      </ButtonBase>
    );
  };

  return (
    <Paper>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
          gap: '8px',
          boxSizing: 'border-box',
          width: '100%',
          p: '8px',
        }}
      >
        {colors.map((value, index) => {
          const selected = samples[index] === current;
          return (
            <ButtonBase
              key={value}
              disableRipple
              title={value}
              aria-label={value}
              aria-pressed={selected}
              onClick={() => onChange?.(samples[index])}
              sx={[cellSx(selected), { color: 'common.white' }]}
              style={{ backgroundColor: value }}
            >
              {selected && <CheckIcon />}
            </ButtonBase>
          );
        })}
        <ColorInput
          color={color}
          resettable={false}
          renderButton={renderCustom}
          onChange={onChange}
        />
        <ButtonBase
          disableRipple
          title="색상 초기화"
          aria-label="색상 초기화"
          onClick={() => onChange?.('')}
          sx={[cellSx(false), { border: 1, borderColor: 'divider' }]}
        >
          <FormatColorResetIcon />
        </ButtonBase>
      </Box>
    </Paper>
  );
}

ColorPalette.propTypes = {
  color: PropTypes.string,
  colors: PropTypes.arrayOf(PropTypes.string),
  onChange: PropTypes.func,
};

export default ColorPalette;

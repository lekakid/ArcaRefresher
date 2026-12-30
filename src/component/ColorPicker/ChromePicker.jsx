import { useState } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  ButtonBase,
  IconButton,
  InputBase,
  Paper,
  Slider,
  Stack,
  Typography,
} from '@mui/material';
import ColorizeIcon from '@mui/icons-material/Colorize';
import FormatColorResetIcon from '@mui/icons-material/FormatColorReset';
import UnfoldMoreIcon from '@mui/icons-material/UnfoldMore';

import {
  hexToHsva,
  hslToHsva,
  hsvaToHex,
  hsvaToHsl,
  hsvaToRgb,
  rgbToHsva,
} from 'func/color';

const FORMATS = ['RGB', 'HSL', 'HEX'];
const BLACK = { h: 0, s: 0, v: 0, a: 1 };
const CHECKER =
  'repeating-conic-gradient(#ccc 0% 25%, #fff 0% 50%) 0 0 / 8px 8px';
const HUE_GRADIENT =
  'linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)';
const ARROWS = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
};

const clamp = (value, max) => Math.min(Math.max(value, 0), max);

// 표기가 달라도 같은 색이면 같은 문자열이 된다.
const normalize = (color) => {
  const hsva = hexToHsva(color);
  return hsva ? hsvaToHex(hsva, { alpha: true }) : '';
};

const read = (color) => ({
  seen: color,
  sent: normalize(color),
  hsva: hexToHsva(color) ?? BLACK,
});

// 무채색으로 바뀌면 알 수 없게 되는 색조와 채도를 이전 값으로 유지한다.
const keepHue = (next, prev) => ({
  ...next,
  h: next.s === 0 ? prev.h : next.h,
  s: next.v === 0 ? prev.s : next.s,
});

// 배경은 --rail로 받는다. sx로 넣으면 색이 바뀔 때마다 CSS 클래스가 새로 생긴다.
const sliderSx = {
  display: 'block',
  height: 10,
  padding: '6px 0',
  '@media (pointer: coarse)': { padding: '8px 0' },
  '& .MuiSlider-rail': { opacity: 1, background: 'var(--rail)' },
  '& .MuiSlider-thumb': {
    width: 14,
    height: 14,
    backgroundColor: '#fff',
    border: '1px solid rgba(0, 0, 0, 0.3)',
  },
};

function Field({ label, value, numeric, onInput }) {
  // 입력하는 동안에는 입력한 글자를 그대로 보여 준다.
  const [draft, setDraft] = useState(null);

  return (
    <Box sx={{ flex: 1, minWidth: 0, textAlign: 'center' }}>
      <InputBase
        value={draft ?? value}
        onChange={(e) => {
          setDraft(e.target.value);
          onInput(e.target.value.trim());
        }}
        onBlur={() => setDraft(null)}
        slotProps={{
          input: {
            'aria-label': label,
            inputMode: numeric ? 'numeric' : 'text',
            spellCheck: false,
            style: { textAlign: 'center', padding: '2px 0' },
          },
        }}
        sx={{
          width: '100%',
          fontSize: 12,
          border: 1,
          borderColor: 'divider',
          borderRadius: '4px',
          '&.Mui-focused': { borderColor: 'primary.main' },
        }}
      />
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
    </Box>
  );
}

Field.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  numeric: PropTypes.bool,
  onInput: PropTypes.func.isRequired,
};

function ChromePicker({ color, alpha = false, onChange, onReset }) {
  const [state, setState] = useState(() => read(color));
  const [format, setFormat] = useState(FORMATS[0]);

  // 방금 알린 값이 돌아온 것이 아니라 밖에서 바뀐 경우에만 다시 읽는다.
  if (color !== state.seen) {
    setState(
      normalize(color) === state.sent ? { ...state, seen: color } : read(color),
    );
  }

  const { hsva } = state;
  const rgb = hsvaToRgb(hsva);
  const hsl = hsvaToHsl(hsva);
  const opacity = alpha ? hsva.a : 1;
  const solid = hsvaToHex(hsva);
  const saturation = Math.round(hsva.s);
  const brightness = Math.round(hsva.v);

  const update = (next) => {
    const hex = hsvaToHex(next, { alpha });
    setState((prev) => ({ ...prev, hsva: next, sent: hex }));
    onChange?.(hex);
  };

  const moveTo = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    update({
      ...hsva,
      s: clamp(((e.clientX - rect.left) / rect.width) * 100, 100),
      v: clamp(100 - ((e.clientY - rect.top) / rect.height) * 100, 100),
    });
  };

  const handlePointerDown = (e) => {
    if (e.button !== 0) return;

    e.preventDefault();
    e.currentTarget.focus();
    e.currentTarget.setPointerCapture(e.pointerId);
    moveTo(e);
  };

  const handlePointerMove = (e) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) moveTo(e);
  };

  const handleKeyDown = (e) => {
    const step = ARROWS[e.key];
    if (!step) return;

    e.preventDefault();
    update({
      ...hsva,
      s: clamp(hsva.s + step[0], 100),
      v: clamp(hsva.v + step[1], 100),
    });
  };

  const handleEyeDropper = async () => {
    try {
      const { sRGBHex } = await new window.EyeDropper().open();
      const picked = hexToHsva(sRGBHex);
      if (picked) update(keepHue(picked, hsva));
    } catch {
      // 사용자가 취소한 경우
    }
  };

  const numberField = (label, value, max, apply) => ({
    label,
    value: Math.round(value),
    numeric: true,
    onInput: (text) => {
      const number = Number(text);
      if (text === '' || !Number.isFinite(number)) return;
      apply(clamp(number, max));
    },
  });

  const rgbField = (label, key) =>
    numberField(label, rgb[key], 255, (value) =>
      update(keepHue(rgbToHsva({ ...rgb, [key]: value }), hsva)),
    );

  const hslField = (label, key, max) =>
    numberField(label, hsl[key], max, (value) =>
      update(hslToHsva({ ...hsl, [key]: value })),
    );

  const alphaField = numberField('A', hsva.a * 100, 100, (value) =>
    update({ ...hsva, a: value / 100 }),
  );

  let fields;
  if (format === 'HEX') {
    fields = [
      {
        label: 'HEX',
        value: hsvaToHex(hsva, { alpha }).slice(1).toUpperCase(),
        onInput: (text) => {
          const next = hexToHsva(text);
          if (next) update(keepHue(next, hsva));
        },
      },
    ];
  } else {
    fields =
      format === 'RGB'
        ? [rgbField('R', 'r'), rgbField('G', 'g'), rgbField('B', 'b')]
        : [
            hslField('H', 'h', 360),
            hslField('S', 's', 100),
            hslField('L', 'l', 100),
          ];
    if (alpha) fields.push(alphaField);
  }

  return (
    <Paper sx={{ width: 260 }}>
      <Box
        role="slider"
        tabIndex={0}
        aria-label="채도와 명도"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={saturation}
        aria-valuetext={`채도 ${saturation}%, 명도 ${brightness}%`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onKeyDown={handleKeyDown}
        sx={(theme) => ({
          position: 'relative',
          height: 130,
          borderRadius: 'inherit',
          borderBottomLeftRadius: 0,
          borderBottomRightRadius: 0,
          cursor: 'crosshair',
          touchAction: 'none',
          '&:focus-visible': {
            outline: `2px solid ${theme.palette.primary.main}`,
            outlineOffset: 1,
          },
        })}
        style={{
          background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${hsva.h}, 100%, 50%))`,
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            width: 12,
            height: 12,
            transform: 'translate(-50%, -50%)',
            border: '2px solid #fff',
            borderRadius: '50%',
            boxShadow: '0 0 2px 1px rgba(0, 0, 0, 0.5)',
            pointerEvents: 'none',
          }}
          style={{ left: `${hsva.s}%`, top: `${100 - hsva.v}%` }}
        />
      </Box>
      <Stack
        direction="row"
        spacing={1}
        sx={{ alignItems: 'center', px: 1, pt: 1 }}
      >
        {'EyeDropper' in window && (
          <IconButton
            size="small"
            aria-label="스포이트"
            onClick={handleEyeDropper}
          >
            <ColorizeIcon fontSize="small" />
          </IconButton>
        )}
        <Box
          sx={{
            flexShrink: 0,
            width: 28,
            height: 28,
            borderRadius: '50%',
            border: 1,
            borderColor: 'divider',
          }}
          style={{
            background: `linear-gradient(rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${opacity}), rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${opacity})), ${CHECKER}`,
          }}
        />
        <Box sx={{ flex: 1, minWidth: 0, px: '7px' }}>
          <Slider
            aria-label="색조"
            track={false}
            max={360}
            value={Math.round(hsva.h)}
            onChange={(_, h) => update({ ...hsva, h })}
            sx={sliderSx}
            style={{ '--rail': HUE_GRADIENT }}
          />
          {alpha && (
            <Slider
              aria-label="불투명도"
              track={false}
              value={Math.round(hsva.a * 100)}
              onChange={(_, a) => update({ ...hsva, a: a / 100 })}
              sx={sliderSx}
              style={{
                '--rail': `linear-gradient(to right, transparent, ${solid}), ${CHECKER}`,
              }}
            />
          )}
        </Box>
        {onReset && (
          <IconButton
            size="small"
            title="색상 초기화"
            aria-label="색상 초기화"
            onClick={onReset}
          >
            <FormatColorResetIcon fontSize="small" />
          </IconButton>
        )}
      </Stack>
      <Stack
        direction="row"
        spacing={0.5}
        sx={{ alignItems: 'flex-start', p: 1 }}
      >
        {fields.map((field) => (
          <Field key={`${format}-${field.label}`} {...field} />
        ))}
        <ButtonBase
          aria-label="색상 입력 형식 전환"
          onClick={() =>
            setFormat(FORMATS[(FORMATS.indexOf(format) + 1) % FORMATS.length])
          }
          sx={{
            height: 24,
            borderRadius: '4px',
            '&:hover': { backgroundColor: 'action.hover' },
            '&.Mui-focusVisible': { backgroundColor: 'action.focus' },
          }}
        >
          <UnfoldMoreIcon fontSize="small" />
        </ButtonBase>
      </Stack>
    </Paper>
  );
}

ChromePicker.propTypes = {
  color: PropTypes.string,
  alpha: PropTypes.bool,
  onChange: PropTypes.func,
  onReset: PropTypes.func,
};

export default ChromePicker;

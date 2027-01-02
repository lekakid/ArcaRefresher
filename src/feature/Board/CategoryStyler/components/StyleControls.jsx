import { useId } from 'react';
import PropTypes from 'prop-types';
import { Box, Divider } from '@mui/material';
import ReplayIcon from '@mui/icons-material/Replay';

import { ColorInput } from 'components';

import StyleButton, { toolNameSx, toolSx } from './StyleButton';
import {
  COLOR_FIELDS,
  DEFAULT_STYLE,
  RESET_NAME,
  TOGGLE_FIELDS,
} from './fields';

const toolbarSx = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
};

// 설정의 표에서 이름 줄과 행이 함께 쓰는 격자.
// 자식은 항상 6개이며, 색상과 토글, 토글과 초기화 사이의 여백 칸은 비워 둔다.
export const gridSx = {
  display: 'grid',
  gridTemplateColumns: {
    xs: '38px 38px 10px 33px 33px 33px 10px 33px',
    sm: '46px 46px 16px 46px 46px 46px 16px 46px',
  },
  justifyItems: 'center',
  alignItems: 'center',
  paddingRight: { xs: 0.5, sm: 1 },
  '& > :nth-child(1)': { gridColumn: 1 },
  '& > :nth-child(2)': { gridColumn: 2 },
  '& > :nth-child(3)': { gridColumn: 4 },
  '& > :nth-child(4)': { gridColumn: 5 },
  '& > :nth-child(5)': { gridColumn: 6 },
  '& > :nth-child(6)': { gridColumn: 8 },
};

// 편집 창의 색상 칸: 색상 버튼 밑에 이름
const colorToolSx = {
  ...toolSx,
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
};

const colorButtonSx = {
  margin: 0,
  width: 32,
  height: 32,
  minWidth: 32,
  minHeight: 32,
  padding: 0,
};

const separator = (
  <Divider
    orientation="vertical"
    sx={{ height: 28, alignSelf: 'center', marginX: 0.25 }}
  />
);

// 색상, 토글, 초기화 버튼. compact면 설정의 표, 아니면 편집 창의 모양
function StyleControls({ label, value, styled, onChange, compact, sx }) {
  const idPrefix = useId();

  return (
    <Box sx={[compact ? gridSx : toolbarSx, sx]}>
      {COLOR_FIELDS.map(({ key, name, title }) => {
        // 글머리가 없는 게시물에는 배지가 없다.
        const disabled = key === 'badge' && label === '글머리없음';
        if (compact && disabled) return <span key={key} />;

        const id = `${idPrefix}${key}`;
        const input = (
          <ColorInput
            key={key}
            disabled={disabled}
            color={value[key]}
            onChange={(color) => onChange({ [key]: color })}
            buttonProps={{
              id,
              title,
              'aria-label': `${label} ${title}, ${value[key] || '지정 안 함'}`,
              sx: colorButtonSx,
            }}
          />
        );
        if (compact) return input;

        return (
          <Box key={key} sx={colorToolSx}>
            {input}
            <Box
              component="label"
              htmlFor={id}
              sx={[
                toolNameSx,
                {
                  // 사이트 CSS가 label에 여백을 줄 수 있어 직접 지정한다.
                  margin: '2px 0 0',
                  color: disabled ? 'text.disabled' : 'action.active',
                  cursor: disabled ? 'default' : 'pointer',
                },
              ]}
            >
              {name}
            </Box>
          </Box>
        );
      })}
      {!compact && separator}
      {TOGGLE_FIELDS.map(({ key, name, title, Icon }) => (
        <StyleButton
          key={key}
          compact={compact}
          pressed={!!value[key]}
          name={name}
          title={title}
          aria-label={`${label} ${title}`}
          onClick={() => onChange({ [key]: !value[key] })}
        >
          <Icon sx={{ fontSize: 20 }} />
        </StyleButton>
      ))}
      {!compact && separator}
      <StyleButton
        compact={compact}
        name={RESET_NAME}
        title={RESET_NAME}
        aria-label={`${label} ${RESET_NAME}`}
        disabled={!styled}
        // 표에서는 지정한 스타일이 있는 행에만 보이고 자리는 유지한다.
        sx={compact && !styled ? { visibility: 'hidden' } : undefined}
        onClick={() => onChange(DEFAULT_STYLE)}
      >
        <ReplayIcon sx={{ fontSize: 20 }} />
      </StyleButton>
    </Box>
  );
}

StyleControls.propTypes = {
  label: PropTypes.string,
  value: PropTypes.object.isRequired,
  styled: PropTypes.bool,
  onChange: PropTypes.func.isRequired,
  compact: PropTypes.bool,
  sx: PropTypes.object,
};

export default StyleControls;

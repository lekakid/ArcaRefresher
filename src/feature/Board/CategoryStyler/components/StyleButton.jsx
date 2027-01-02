import PropTypes from 'prop-types';
import { Box, ButtonBase } from '@mui/material';

const baseSx = {
  flexDirection: 'column',
  borderRadius: '4px',
  color: 'action.active',
  '&.Mui-focusVisible': {
    outline: '2px solid',
    outlineColor: 'primary.main',
    outlineOffset: '2px',
  },
  '&.Mui-disabled': { opacity: 0.35 },
};

// 편집 창: 아이콘 밑에 이름. 색상 칸도 같은 크기로 맞춰 아래쪽을 나란히 둔다.
export const toolSx = {
  justifyContent: 'flex-end',
  minWidth: 42,
  height: 54,
  padding: '0 3px 4px',
};

// 편집 창에서 아이콘을 담는 정사각형. 색상 버튼과 크기가 같다.
const faceSx = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 32,
  height: 32,
  borderRadius: '4px',
  'button:hover > &': { backgroundColor: 'action.hover' },
};

const onFaceSx = {
  color: 'primary.contrastText',
  '&, button:hover > &': { backgroundColor: 'primary.main' },
};

// 편집 창의 버튼 이름
export const toolNameSx = {
  fontSize: 11,
  lineHeight: '14px',
  whiteSpace: 'nowrap',
};

// 설정의 표: 아이콘만 표시. 모바일, 태블릿, PC 순으로 크기가 다르다.
const cellSx = {
  width: { xs: 33, sm: 40, lg: 32 },
  height: { xs: 36, sm: 40, lg: 32 },
  '&:hover': { backgroundColor: 'action.hover' },
};

const onSx = {
  backgroundColor: 'primary.main',
  color: 'primary.contrastText',
  '&:hover': { backgroundColor: 'primary.main' },
};

const offCellSx = {
  color: 'action.disabled',
  '&:hover': { backgroundColor: 'action.hover', color: 'action.active' },
};

/**
 * 스타일 편집 버튼. compact면 설정의 표, 아니면 편집 창의 모양입니다.
 * pressed를 지정하면 토글 버튼이 됩니다.
 */
function StyleButton({ compact, pressed, name, sx, children, ...props }) {
  if (compact) {
    return (
      <ButtonBase
        aria-pressed={pressed}
        sx={[
          baseSx,
          cellSx,
          pressed === true && onSx,
          pressed === false && offCellSx,
          sx,
        ]}
        {...props}
      >
        {children}
      </ButtonBase>
    );
  }

  return (
    <ButtonBase
      // 물결 효과가 정사각형 밖의 이름까지 번지지 않게 한다.
      disableRipple
      aria-pressed={pressed}
      sx={[baseSx, toolSx, sx]}
      {...props}
    >
      <Box component="span" sx={[faceSx, pressed === true && onFaceSx]}>
        {children}
      </Box>
      <Box component="span" sx={[toolNameSx, { marginTop: '2px' }]}>
        {name}
      </Box>
    </ButtonBase>
  );
}

StyleButton.propTypes = {
  compact: PropTypes.bool,
  pressed: PropTypes.bool,
  name: PropTypes.string,
  sx: PropTypes.object,
  children: PropTypes.node,
};

export default StyleButton;

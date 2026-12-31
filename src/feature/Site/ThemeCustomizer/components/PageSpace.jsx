import PropTypes from 'prop-types';
import { GlobalStyles } from '@mui/material';

export const SIDE_WIDTH = 350;
export const BOTTOM_HEIGHT = 270;
export const SHEET_HEIGHT = '52vh';

// 고정한 패널이 사이트를 가리지 않게 여백을 만든다. 고정된 상단 바도 함께 줄인다.
function getStyles(position) {
  if (position === 'left' || position === 'right') {
    const padding = position === 'left' ? 'paddingLeft' : 'paddingRight';
    return {
      html: { [padding]: `${SIDE_WIDTH}px !important` },
      'html.navbar-fixed .body .navbar-wrapper': {
        [position]: `${SIDE_WIDTH}px !important`,
      },
      // 좁아진 영역을 넘지 않게 함
      '.body .content-wrapper, .body .root-container': {
        maxWidth: '100% !important',
      },
    };
  }
  if (position === 'bottom') {
    return { html: { paddingBottom: `${BOTTOM_HEIGHT}px !important` } };
  }
  if (position === 'sheet') {
    return { html: { paddingBottom: `${SHEET_HEIGHT} !important` } };
  }
  return {};
}

export default function PageSpace({ position }) {
  return <GlobalStyles styles={getStyles(position)} />;
}

PageSpace.propTypes = {
  position: PropTypes.oneOf(['float', 'left', 'right', 'bottom', 'sheet'])
    .isRequired,
};

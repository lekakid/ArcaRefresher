import { useState } from 'react';
import PropTypes from 'prop-types';
import { Box } from '@mui/material';
import { alpha } from '@mui/material/styles';

import useDragSelect from './useDragSelect';

// 이미지 위의 버튼이 이미지 색에 묻히지 않게 하는 배경
const overlay = (opacity) => ({
  backgroundColor: (theme) => alpha(theme.palette.background.paper, opacity),
});

function gridSx(mobile, columnWidth) {
  return {
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    overflowY: 'auto',
    // 카드의 체크박스가 떠 있는 막대 위로 올라오지 않게 함
    isolation: 'isolate',
    display: 'grid',
    gridTemplateColumns: `repeat(auto-fill, minmax(${columnWidth}px, 1fr))`,
    gridAutoRows: 'max-content',
    alignContent: 'start',
    gap: mobile ? 1.5 : 1.75,
    p: mobile ? 1.5 : 2,
    // 떠 있는 막대에 마지막 줄이 가려지지 않게 함
    pb: 'calc(104px + env(safe-area-inset-bottom))',
    scrollPaddingBottom: 104,
    userSelect: 'none',
    WebkitTouchCallout: 'none',
    '& .gallery-check': overlay(0.7),
    '& .gallery-check:hover': overlay(0.9),
  };
}

/**
 * 끌어서 범위를 선택할 수 있는 이미지 격자. 자식은 ImageCard를 씁니다.
 * 선택은 카드의 id를 담은 Set입니다.
 */
function ImageGrid({
  mobile,
  columnWidth,
  selection,
  onSelectionChange,
  sx,
  children,
  ...props
}) {
  const [grid, setGrid] = useState(null);

  useDragSelect(grid, selection, onSelectionChange);

  return (
    <Box
      ref={setGrid}
      data-gallery-grid
      sx={[gridSx(mobile, columnWidth), sx]}
      {...props}
    >
      {children}
    </Box>
  );
}

ImageGrid.propTypes = {
  mobile: PropTypes.bool.isRequired,
  columnWidth: PropTypes.number.isRequired,
  selection: PropTypes.instanceOf(Set).isRequired,
  onSelectionChange: PropTypes.func.isRequired,
  sx: PropTypes.object,
  children: PropTypes.node,
};

export default ImageGrid;

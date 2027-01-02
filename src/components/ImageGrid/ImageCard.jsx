import PropTypes from 'prop-types';
import { Box, Checkbox } from '@mui/material';

/**
 * 선택할 수 있는 정사각형 이미지 카드. 이미지를 눌러도 선택이 바뀝니다.
 * overlay는 선택과 상관없이 이미지 위에 겹치는 요소입니다.
 */
function ImageCard({
  id,
  selected,
  onToggle,
  title,
  checkboxLabel,
  overlay,
  children,
}) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Box
        className="gallery-pic"
        data-key={id}
        sx={{
          position: 'relative',
          boxShadow: selected
            ? (theme) => `0 0 0 3px ${theme.palette.primary.main}`
            : 'none',
        }}
      >
        <Box
          component="label"
          title={title}
          sx={{
            display: 'block',
            position: 'relative',
            aspectRatio: '1',
            m: 0,
            overflow: 'hidden',
            backgroundColor: 'action.hover',
            cursor: 'pointer',
          }}
        >
          <Checkbox
            className="gallery-check"
            checked={selected}
            onChange={() => onToggle(id)}
            slotProps={{ input: { 'aria-label': checkboxLabel } }}
            sx={{ position: 'absolute', top: 0, left: 0, zIndex: 1 }}
          />
          {children}
        </Box>
        {overlay}
      </Box>
    </Box>
  );
}

ImageCard.propTypes = {
  id: PropTypes.string.isRequired,
  selected: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
  title: PropTypes.string,
  checkboxLabel: PropTypes.string.isRequired,
  overlay: PropTypes.node,
  children: PropTypes.node.isRequired,
};

export default ImageCard;

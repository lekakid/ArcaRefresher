import PropTypes from 'prop-types';
import { Box } from '@mui/material';

import { getContrastYIQ } from '../color';

// 글머리 배지와 제목으로 보여주는 게시물 한 줄의 미리보기
function StylePreview({ label, value, sx }) {
  const { badge, bgcolor, bold, through } = value;

  return (
    <Box
      sx={[
        {
          display: 'flex',
          alignItems: 'center',
          minWidth: 0,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          // 표에서 폭에 따라 바꿀 수 있도록 style이 아닌 sx로 지정한다.
          '& > .badge': { margin: '0 5px 0 8px' },
        },
        sx,
      ]}
      style={{
        ...(bgcolor && {
          background: `linear-gradient(90deg, ${bgcolor}, rgba(0, 0, 0, 0))`,
          color: getContrastYIQ(bgcolor),
        }),
        ...(bold && { fontWeight: 'bold' }),
        ...(through && { textDecoration: 'line-through' }),
      }}
    >
      <span
        // text-bg-success의 배경색은 !important라 색을 지정하면 덮을 수 없다.
        className={badge ? 'badge' : 'badge text-bg-success'}
        style={
          badge
            ? { backgroundColor: badge, color: getContrastYIQ(badge) }
            : undefined
        }
      >
        {label}
      </span>
      <span>게시물 제목</span>
    </Box>
  );
}

StylePreview.propTypes = {
  label: PropTypes.string,
  value: PropTypes.object.isRequired,
  sx: PropTypes.object,
};

export default StylePreview;

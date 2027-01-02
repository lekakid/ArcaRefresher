import { memo } from 'react';
import PropTypes from 'prop-types';
import { Box } from '@mui/material';

import StyleControls from '../components/StyleControls';
import StylePreview from '../components/StylePreview';
import useCategoryStyle from '../components/useCategoryStyle';

function CategoryRow({ id, label }) {
  const { style, styled, update } = useCategoryStyle(id);

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        '& + &': { borderTop: '1px solid', borderColor: 'divider' },
      }}
    >
      <StylePreview
        label={label}
        value={style}
        sx={{
          flex: 1,
          alignSelf: 'stretch',
          minHeight: { xs: 44, sm: 52, lg: 44 },
          '& > .badge': {
            margin: {
              xs: '0 4px 0 10px',
              sm: '0 5px 0 16px',
              lg: '0 5px 0 8px',
            },
            overflow: { xs: 'hidden', sm: 'visible' },
            textOverflow: 'ellipsis',
          },
          // 모바일에서는 자리가 좁아 '게시물 제목'을 숨긴다.
          '& > .badge + span': { display: { xs: 'none', sm: 'inline' } },
        }}
      />
      <StyleControls
        compact
        label={label}
        value={style}
        styled={styled}
        onChange={update}
      />
    </Box>
  );
}

CategoryRow.propTypes = {
  id: PropTypes.string.isRequired,
  label: PropTypes.string,
};

export default memo(CategoryRow);

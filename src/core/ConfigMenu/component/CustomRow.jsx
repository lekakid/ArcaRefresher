import { forwardRef } from 'react';
import PropTypes from 'prop-types';
import { ListItem } from '@mui/material';

import { useSearchRow } from '../hooks';

// ConfigSection 바로 아래에 ListItem 대신 두는, 검색 가능한 행
const CustomRow = forwardRef(({ keywords, divider, sx, ...props }, ref) => {
  const { searchSx, matchProps } = useSearchRow(keywords, divider);

  return (
    <ListItem
      ref={ref}
      divider={divider}
      {...props}
      {...matchProps}
      sx={[...(Array.isArray(sx) ? sx : [sx]), searchSx]}
    />
  );
});

CustomRow.propTypes = {
  keywords: PropTypes.arrayOf(PropTypes.string),
  divider: PropTypes.bool,
  sx: PropTypes.oneOfType([PropTypes.object, PropTypes.array, PropTypes.func]),
};

export default CustomRow;

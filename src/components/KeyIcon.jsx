import PropTypes from 'prop-types';
import { Typography } from '@mui/material';

function KeyIcon({ title, sx, ...props }) {
  return (
    <Typography
      component="span"
      variant="caption"
      {...props}
      sx={[
        {
          display: 'flex',
          flexShrink: 0,
          alignItems: 'center',
          justifyContent: 'center',
          minWidth: 22,
          height: 22,
          paddingX: '5px',
          marginX: 1,
          border: '1px solid currentColor',
          borderBottomWidth: 2,
          borderRadius: '4px',
          color: 'text.secondary',
          fontWeight: 500,
          whiteSpace: 'nowrap',
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {title}
    </Typography>
  );
}

KeyIcon.propTypes = {
  title: PropTypes.string,
  sx: PropTypes.oneOfType([PropTypes.object, PropTypes.array, PropTypes.func]),
};

export default KeyIcon;

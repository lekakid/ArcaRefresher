import PropTypes from 'prop-types';
import { List, Paper, Typography } from '@mui/material';

function ConfigSection({ title, children }) {
  // 상위 Stack의 gap으로 간격을 두므로 Fragment를 다른 요소로 감싸지 않는다
  return (
    <>
      {title && <Typography variant="subtitle2">{title}</Typography>}
      <Paper>
        <List disablePadding>{children}</List>
      </Paper>
    </>
  );
}

ConfigSection.propTypes = {
  title: PropTypes.string,
  children: PropTypes.node,
};

export default ConfigSection;

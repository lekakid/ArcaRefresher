import { useContext } from 'react';
import PropTypes from 'prop-types';
import { ListItemIcon, MenuItem, Typography } from '@mui/material';

import { MenuContext } from '../hooks/useContextMenu';

/**
 * 우클릭 메뉴 항목. 클릭하면 onClick을 실행하고 메뉴를 닫습니다.
 */
function ContextMenuItem({ icon, primary, onClick }) {
  const { closeMenu } = useContext(MenuContext);

  const handleClick = () => {
    closeMenu();
    onClick();
  };

  return (
    <MenuItem onClick={handleClick}>
      <ListItemIcon>{icon}</ListItemIcon>
      <Typography>{primary}</Typography>
    </MenuItem>
  );
}

ContextMenuItem.propTypes = {
  icon: PropTypes.node,
  primary: PropTypes.node,
  onClick: PropTypes.func.isRequired,
};

export default ContextMenuItem;

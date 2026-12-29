import { useContext } from 'react';
import { flushSync } from 'react-dom';
import PropTypes from 'prop-types';
import { ListItemIcon, MenuItem, Typography } from '@mui/material';

import { MenuContext } from '../hooks/useContextMenu';

/**
 * 우클릭 메뉴 항목. 클릭하면 onClick을 실행하고 메뉴를 닫습니다.
 */
function ContextMenuItem({ icon, primary, onClick }) {
  const { closeMenu } = useContext(MenuContext);

  const handleClick = () => {
    // 메뉴가 열린 채로 창을 열면 창이 메뉴의 disableScrollLock을 이어받아
    // 뒤 페이지가 스크롤된다. 메뉴를 먼저 완전히 닫는다.
    flushSync(closeMenu);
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

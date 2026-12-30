import { useContext } from 'react';
import { flushSync } from 'react-dom';
import PropTypes from 'prop-types';
import { ListItemIcon, MenuItem, Typography } from '@mui/material';

import { MenuContext } from '../hooks/useContextMenu';

/**
 * 우클릭 메뉴 항목. 클릭하면 onClick을 실행하고 메뉴를 닫습니다.
 * @param {object} props
 * @param {React.ReactNode} [props.icon]    항목 아이콘
 * @param {React.ReactNode} [props.primary] 항목 문구
 * @param {string} [props.shortKey]         메뉴가 열려 있을 때 항목을 실행할 키의
 *   e.code 값(예: 'KeyC', 'Digit1'). 한 메뉴에 함께 나오는 항목끼리 겹치면 안 됩니다.
 * @param {boolean} [props.disabled]        true면 클릭과 단축키로 실행할 수 없습니다.
 * @param {() => void} props.onClick        실행할 동작
 */
function ContextMenuItem({
  icon,
  primary,
  shortKey,
  disabled = false,
  onClick,
}) {
  const { closeMenu } = useContext(MenuContext);

  const handleClick = () => {
    // 단축키는 item.click()으로 실행하므로 비활성 상태를 여기서도 확인한다.
    if (disabled) return;

    // 메뉴가 열린 채로 창을 열면 창이 메뉴의 disableScrollLock을 이어받아
    // 뒤 페이지가 스크롤된다. 메뉴를 먼저 완전히 닫는다.
    flushSync(closeMenu);
    onClick();
  };

  const keyLabel = shortKey?.replace(/^(Key|Digit)/, '');

  return (
    <MenuItem
      data-shortkey={shortKey}
      aria-keyshortcuts={keyLabel}
      disabled={disabled}
      onClick={handleClick}
    >
      <ListItemIcon>{icon}</ListItemIcon>
      <Typography noWrap sx={{ flexGrow: 1 }}>
        {primary}
      </Typography>
      {keyLabel && (
        <Typography
          aria-hidden
          variant="caption"
          sx={{
            display: 'flex',
            flexShrink: 0,
            alignItems: 'center',
            justifyContent: 'center',
            minWidth: 22,
            height: 22,
            marginLeft: 3,
            border: 1,
            borderBottomWidth: 2,
            borderColor: 'divider',
            borderRadius: '4px',
            color: 'text.secondary',
            fontWeight: 500,
          }}
        >
          {keyLabel}
        </Typography>
      )}
    </MenuItem>
  );
}

ContextMenuItem.propTypes = {
  icon: PropTypes.node,
  primary: PropTypes.node,
  shortKey: PropTypes.string,
  disabled: PropTypes.bool,
  onClick: PropTypes.func.isRequired,
};

export default ContextMenuItem;

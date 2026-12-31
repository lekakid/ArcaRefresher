import { useDispatch } from 'react-redux';
import FastRewindIcon from '@mui/icons-material/FastRewind';

import { ContextMenuItem } from 'core/ContextMenu/components';
import { useContextMenu } from 'core/ContextMenu/hooks';

import { toggleTemporaryDisabled } from '../slice';

// 우클릭 메뉴
function Base64() {
  const dispatch = useDispatch();

  const target = useContextMenu('.base64');

  const handleClick = () => {
    dispatch(toggleTemporaryDisabled());
  };

  if (!target) return null;
  return (
    <ContextMenuItem
      icon={<FastRewindIcon />}
      primary="복호화 임시해제"
      shortKey="KeyV"
      onClick={handleClick}
    />
  );
}

export default Base64;

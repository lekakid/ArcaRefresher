import { useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import CommentIcon from '@mui/icons-material/Comment';

import { USER_CONTEXT_TARGET } from 'constants/selector';
import { ContextMenuItem } from 'core/ContextMenu/components';
import { useContextMenu } from 'core/ContextMenu/hooks';
import { getTargetUser } from 'func/user';

import { setInputUser } from '../slice';
import info from '../info';

function Memo() {
  const dispatch = useDispatch();
  const { memo, contextRange } = useSelector((state) => state[info.id].storage);

  const target = useContextMenu(
    USER_CONTEXT_TARGET[contextRange] ?? USER_CONTEXT_TARGET.nickname,
  );

  const data = useMemo(() => getTargetUser(target), [target]);

  if (!data) return null;

  const uid = data.toUID();
  const serializableUser = {
    id: data.toUID(),
    nick: data.toString(),
    type: data.type,
  };
  const label = `메모 ${memo[uid]?.msg ? `(${memo[uid].msg})` : ''}`;
  return (
    <ContextMenuItem
      icon={<CommentIcon />}
      primary={label}
      shortKey="KeyW"
      onClick={() => dispatch(setInputUser(serializableUser))}
    />
  );
}

export default Memo;

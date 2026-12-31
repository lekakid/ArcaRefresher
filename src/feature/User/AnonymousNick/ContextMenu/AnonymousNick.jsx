import { useDispatch, useSelector } from 'react-redux';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';

import { ARTICLE_USER_INFO } from 'constants/selector';
import { ContextMenuItem } from 'core/ContextMenu/components';
import { useContextMenu } from 'core/ContextMenu/hooks';
import { markUsed } from 'store/usage';

import { toggleShow } from '../slice';
import info from '../info';

// 익명화하면 원래 닉네임이 숨겨지므로 익명 닉네임에서도 메뉴를 열 수 있어야 한다.
const CONTEXT_TARGET = `${ARTICLE_USER_INFO}, .article-wrapper .anonymous`;

function AnonymousNick() {
  const dispatch = useDispatch();
  const { show } = useSelector((state) => state[info.id]);

  const target = useContextMenu(CONTEXT_TARGET);

  if (!target) return null;
  return (
    <ContextMenuItem
      icon={<PeopleAltOutlinedIcon />}
      primary={show ? '익명화 해제' : '익명화'}
      shortKey="KeyN"
      onClick={() => {
        // 켤 때만 기록한다
        if (!show) markUsed(info.id, 'toggle');
        dispatch(toggleShow());
      }}
    />
  );
}

export default AnonymousNick;

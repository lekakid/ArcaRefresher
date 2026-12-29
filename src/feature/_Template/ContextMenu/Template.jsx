import { useMemo } from 'react';
import PersonIcon from '@mui/icons-material/Person';

import { USER_INFO } from 'constants/selector';
import { ContextMenuItem } from 'core/ContextMenu/component';
import { useContextMenu } from 'core/ContextMenu/hooks';
import { getTargetUser } from 'func/user';

// 우클릭 메뉴
function ContextMenu() {
  // 메뉴를 표시할 대상 등록. 선택자가 null이면 등록하지 않습니다.
  const target = useContextMenu(USER_INFO);

  // 대상에서 필요한 정보를 추출. 대상이 없으면 null
  const data = useMemo(() => getTargetUser(target), [target]);

  const handleClick = () => {
    // 클릭 시 동작 작성. 메뉴는 자동으로 닫힙니다.
  };

  if (!data) return null;
  // 항목이 여럿이면 fragment로 묶습니다.
  return (
    <ContextMenuItem
      icon={<PersonIcon />}
      primary="MENU_NAME"
      onClick={handleClick}
    />
  );
}

export default ContextMenu;

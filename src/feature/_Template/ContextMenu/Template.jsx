import { useMemo } from 'react';
import PersonIcon from '@mui/icons-material/Person';

import { USER_INFO } from 'constants/selector';
import { ContextMenuItem } from 'core/ContextMenu/components';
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
      // 메뉴가 열린 상태에서 누르면 실행되는 키(e.code, 생략 가능).
      // 한 메뉴에 함께 나올 수 있는 다른 기능의 키와 겹치지 않게 고릅니다.
      shortKey="KeyR"
      onClick={handleClick}
    />
  );
}

export default ContextMenu;

import ConfigMenuDialog from './internal/ConfigMenuDialog';
import ControlButton from './internal/ControlButton';
import HeaderButton from './internal/HeaderButton';
import MovedNotice from './internal/MovedNotice';

function ConfigMenu() {
  return (
    <>
      <ConfigMenuDialog />
      <ControlButton />
      {/* @temporary 4.1.0 설정 버튼 이동 안내 */}
      <HeaderButton />
      <MovedNotice />
    </>
  );
}

export default ConfigMenu;

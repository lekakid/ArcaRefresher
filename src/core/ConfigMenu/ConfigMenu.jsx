import ConfigMenuDialog from './internal/ConfigMenuDialog';
import ControlButton from './internal/ControlButton';
import HeaderButton from './internal/HeaderButton';
import MovedNotice from './internal/MovedNotice';

function ConfigMenu() {
  return (
    <>
      <ConfigMenuDialog />
      <ControlButton />
      <HeaderButton />
      <MovedNotice />
    </>
  );
}

export default ConfigMenu;

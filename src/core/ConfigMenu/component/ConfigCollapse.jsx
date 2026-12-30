import PropTypes from 'prop-types';
import { Collapse } from '@mui/material';

import { useSearching } from '../hooks';

// 상위 설정 바로 뒤에 두는 Collapse
// 검색 중에는 접힌 하위 설정도 찾을 수 있도록 펼치되, 조작할 수 없게 한다
function ConfigCollapse({ in: open, ...props }) {
  const searching = useSearching();
  const disabled = searching && !open;

  return (
    <Collapse
      {...props}
      data-config-collapse
      in={open || searching}
      // React 18은 inert를 boolean으로 받지 않는다
      inert={disabled ? '' : undefined}
      sx={
        disabled
          ? { opacity: (theme) => theme.palette.action.disabledOpacity }
          : undefined
      }
    />
  );
}

ConfigCollapse.propTypes = {
  in: PropTypes.bool,
};

export default ConfigCollapse;

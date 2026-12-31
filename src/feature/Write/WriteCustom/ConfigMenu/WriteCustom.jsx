import { memo } from 'react';
import { ListItemText, useMediaQuery } from '@mui/material';

import {
  ConfigSection,
  CustomRow,
  SwitchRow,
} from 'core/ConfigMenu/components';

const MOBILE_NOTICE = 'PC 화면에서만 사용할 수 있는 설정입니다.';

function WriteCustom() {
  const mobile = useMediaQuery((theme) => theme.breakpoints.down('lg'));

  return (
    <ConfigSection title="모양 설정">
      {mobile ? (
        <CustomRow keywords={['카테고리 모양 수정', MOBILE_NOTICE]}>
          <ListItemText secondary={MOBILE_NOTICE} />
        </CustomRow>
      ) : (
        <SwitchRow
          primary="카테고리 모양 수정"
          secondary="카테고리 선택 메뉴가 제목 왼쪽에 붙습니다."
          name="categoryAlign"
        />
      )}
    </ConfigSection>
  );
}

export default memo(WriteCustom);

import { memo } from 'react';
import { MenuItem } from '@mui/material';

import {
  ConfigSection,
  SelectRow,
  SwitchRow,
} from 'core/ConfigMenu/components';

function AutoRefresher() {
  return (
    <ConfigSection>
      <SwitchRow divider primary="사용" name="enabled" />
      <SwitchRow
        divider
        primary="게시물 조회 중에도 갱신"
        secondary="단, 1페이지를 확실히 보장할 수 있을 때만 동작합니다."
        name="refreshOnArticle"
      />
      <SelectRow primary="갱신 애니메이션 위치" name="progressPos">
        <MenuItem value="hidden">숨김</MenuItem>
        <MenuItem value="bottom left">왼쪽 아래</MenuItem>
        <MenuItem value="bottom right">오른쪽 아래</MenuItem>
        <MenuItem value="top left">왼쪽 위</MenuItem>
        <MenuItem value="top right">오른쪽 위</MenuItem>
      </SelectRow>
    </ConfigSection>
  );
}

export default memo(AutoRefresher);

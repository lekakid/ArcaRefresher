import { memo } from 'react';
import { MenuItem } from '@mui/material';

import { ConfigSection, SelectRow } from 'core/ConfigMenu/components';

import info from '../info';

function View() {
  return (
    <ConfigSection>
      <SelectRow primary="메뉴 위치" name="position">
        <MenuItem value="beforeHead">게시물 제목 전</MenuItem>
        <MenuItem value="afterHead">게시물 제목 후</MenuItem>
        <MenuItem value="none">사용 안 함</MenuItem>
      </SelectRow>
    </ConfigSection>
  );
}

View.displayName = `ConfigMenuView(${info.id})`;
export default memo(View);

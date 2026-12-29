import { memo } from 'react';
import { List, MenuItem, Paper, Typography } from '@mui/material';

import { SelectRow } from 'core/ConfigMenu/component';

import info from '../info';

function View() {
  return (
    <>
      <Typography variant="subtitle1">{info.name}</Typography>
      <Paper>
        <List disablePadding>
          <SelectRow primary="메뉴 위치" name="position">
            <MenuItem value="beforeHead">게시물 제목 전</MenuItem>
            <MenuItem value="afterHead">게시물 제목 후</MenuItem>
            <MenuItem value="none">사용 안 함</MenuItem>
          </SelectRow>
        </List>
      </Paper>
    </>
  );
}

View.displayName = `ConfigMenuView(${info.id})`;
export default memo(View);

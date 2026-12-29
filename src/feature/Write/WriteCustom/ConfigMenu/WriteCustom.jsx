import { memo } from 'react';
import { List, Paper, Typography, useMediaQuery } from '@mui/material';

import { SwitchRow } from 'core/ConfigMenu/component';
import info from '../info';

function WriteCustom() {
  const mobile = useMediaQuery((theme) => theme.breakpoints.down('lg'));

  return (
    <>
      <Typography variant="subtitle1">{info.name}</Typography>
      <Typography variant="subtitle2">모양 설정</Typography>
      <Paper>
        <List disablePadding>
          {!mobile && (
            <SwitchRow
              divider
              primary="카테고리 모양 수정"
              secondary="카테고리 선택 메뉴가 제목 왼쪽에 붙습니다."
              name="categoryAlign"
            />
          )}
          <SwitchRow
            divider
            primary="다크모드 글작성 배경색 강제 픽스"
            secondary="다크모드에서 글작성 배경색이 흰색으로 뜨는 문제를 수정합니다."
            name="fixDarkModeWriteForm"
          />
        </List>
      </Paper>
    </>
  );
}

export default memo(WriteCustom);

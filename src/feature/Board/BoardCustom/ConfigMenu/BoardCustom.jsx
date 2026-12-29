import { memo } from 'react';
import { List, Paper, Typography } from '@mui/material';

import { SliderRow, SwitchRow } from 'core/ConfigMenu/component';

import info from '../info';

function BoardCustom() {
  return (
    <>
      <Typography variant="subtitle1">{info.name}</Typography>
      <Typography variant="subtitle2">모양 설정</Typography>
      <Paper>
        <List disablePadding>
          <SliderRow
            divider
            primary="게시판 이용자 너비"
            opacityOnChange={0.6}
            name="userinfoWidth"
          />
          <SwitchRow primary="추천 수 표시" name="rateCount" />
        </List>
      </Paper>
      <Typography variant="subtitle2">동작 설정</Typography>
      <Paper>
        <List disablePadding>
          <SwitchRow
            divider
            primary="게시물 새 창에서 열기"
            secondary="게시판 화면에서 게시물을 클릭하면 새 창에서 열리게 합니다."
            name="openArticleNewWindow"
          />
          <SwitchRow
            primary="개선된 게시물 관리 사용"
            secondary="체크박스의 클릭 범위를 여유롭게 만들고 드래그로 한번에 선택할 수 있습니다."
            name="enhancedArticleManage"
          />
        </List>
      </Paper>
      <Typography variant="subtitle2">우클릭 메뉴</Typography>
      <Paper>
        <List disablePadding>
          <SwitchRow
            divider
            primary="우클릭 메뉴 사용"
            name="contextMenuEnabled"
          />
        </List>
      </Paper>
    </>
  );
}

export default memo(BoardCustom);

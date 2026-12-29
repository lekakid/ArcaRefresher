import { memo } from 'react';
import { List, Paper, Typography, MenuItem } from '@mui/material';

import { BACKGROUND, CURRENT, FOREGROUND } from 'func/window';
import { SelectRow, SwitchRow } from 'core/ConfigMenu/component';

import info from '../info';

function UserProfile() {
  return (
    <>
      <Typography variant="subtitle1">{info.name}</Typography>
      <Typography variant="subtitle2">모양 설정</Typography>
      <Paper>
        <List disablePadding>
          <SwitchRow divider primary="이용자 아바타 표시" name="avatar" />
          <SwitchRow
            divider
            primary="반고닉 이용자 고유아이디 표시"
            secondary="로그인 상태에서 정상동작합니다"
            name="showId"
          />
          <SwitchRow
            primary="작성한 댓글 표시"
            secondary="로그인 상태에서만 동작합니다"
            name="indicateMyComment"
          />
        </List>
      </Paper>
      <Typography variant="subtitle2">우클릭 메뉴</Typography>
      <Paper>
        <List disablePadding>
          <SelectRow divider primary="호출 범위" name="contextRange">
            <MenuItem value="articleItem">게시글</MenuItem>
            <MenuItem value="nickname">닉네임</MenuItem>
          </SelectRow>
          <SelectRow primary="프로필 및 검색 창을 여는 방식" name="openType">
            <MenuItem value={CURRENT}>열려있는 창에서</MenuItem>
            <MenuItem value={FOREGROUND}>새 창으로</MenuItem>
            <MenuItem value={BACKGROUND}>백그라운드 창으로</MenuItem>
          </SelectRow>
        </List>
      </Paper>
    </>
  );
}

export default memo(UserProfile);

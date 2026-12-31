import { memo } from 'react';
import { MenuItem } from '@mui/material';

import { BACKGROUND, CURRENT, FOREGROUND } from 'func/window';
import {
  ConfigSection,
  SelectRow,
  SwitchRow,
} from 'core/ConfigMenu/components';

function UserProfile() {
  return (
    <>
      <ConfigSection title="모양 설정">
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
      </ConfigSection>
      <ConfigSection title="우클릭 메뉴">
        <SelectRow divider primary="호출 범위" name="contextRange">
          <MenuItem value="articleItem">게시글</MenuItem>
          <MenuItem value="nickname">닉네임</MenuItem>
        </SelectRow>
        <SelectRow primary="프로필 및 검색 창을 여는 방식" name="openType">
          <MenuItem value={CURRENT}>열려있는 창에서</MenuItem>
          <MenuItem value={FOREGROUND}>새 창으로</MenuItem>
          <MenuItem value={BACKGROUND}>백그라운드 창으로</MenuItem>
        </SelectRow>
      </ConfigSection>
    </>
  );
}

export default memo(UserProfile);

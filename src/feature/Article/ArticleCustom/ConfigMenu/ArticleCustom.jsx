import { memo } from 'react';
import { List, Paper, Typography } from '@mui/material';

import { SliderRow, SwitchRow } from 'core/ConfigMenu/component';

import info from '../info';

function ArticleCustom() {
  return (
    <>
      <Typography variant="subtitle1">{info.name}</Typography>
      <Typography variant="subtitle2">모양 설정</Typography>
      <Paper>
        <List disablePadding>
          <SwitchRow
            divider
            primary="대문 이미지 숨김"
            name="hideDefaultImage"
          />
          <SliderRow
            divider
            primary="이미지 크기"
            opacityOnChange={0.6}
            name="resizeImage"
          />
          <SliderRow
            divider
            primary="동영상 크기"
            opacityOnChange={0.6}
            name="resizeVideo"
          />
          <SwitchRow divider primary="비추천 버튼 숨김" name="hideUnvote" />
        </List>
      </Paper>
      <Typography variant="subtitle2">동작 설정</Typography>
      <Paper>
        <List disablePadding>
          <SwitchRow
            divider
            primary="이미지, 동영상 새 창 열기 방지"
            secondary="새로고침 후에 적용됩니다."
            name="blockMediaNewWindow"
          />
          <SwitchRow
            divider
            primary="모든 동영상 뮤트 해제"
            secondary="첫 영상을 직접 재생해야 합니다."
            name="unmuteVideo"
          />
          <SwitchRow
            divider
            primary="스포일러 경고 무시"
            name="ignoreSpoilerFilter"
          />
          <SwitchRow divider primary="블러 제거" name="removeBlur" />
          <SwitchRow
            divider
            primary="외부 링크 오픈 시 경고 무시"
            secondary="새로고침 후에 적용됩니다."
            name="ignoreExternalLinkWarning"
          />
          <SwitchRow
            divider
            primary="비추천 방지"
            secondary="비추천 버튼을 클릭하면 재확인 창이 표시됩니다."
            name="ratedownGuard"
          />
        </List>
      </Paper>
    </>
  );
}

export default memo(ArticleCustom);

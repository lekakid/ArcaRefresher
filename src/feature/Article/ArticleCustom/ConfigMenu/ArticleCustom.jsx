import { memo } from 'react';
import { MenuItem } from '@mui/material';

import {
  ConfigSection,
  SelectRow,
  SliderRow,
  SwitchRow,
} from 'core/ConfigMenu/components';

function ArticleCustom() {
  return (
    <>
      <ConfigSection title="모양 설정">
        <SwitchRow divider primary="대문 이미지 숨김" name="hideDefaultImage" />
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
        <SelectRow
          primary="비추천 버튼"
          secondary="재확인을 선택하면 비추천하기 전에 확인 창이 표시됩니다."
          name="unvoteButton"
        >
          <MenuItem value="show">표시</MenuItem>
          <MenuItem value="confirm">재확인</MenuItem>
          <MenuItem value="hide">숨김</MenuItem>
        </SelectRow>
      </ConfigSection>
      <ConfigSection title="동작 설정">
        <SwitchRow
          divider
          primary="이미지, 동영상 새 창 열기 방지"
          secondary="새로고침 후에 적용됩니다."
          name="blockMediaNewWindow"
        />
        <SwitchRow
          divider
          primary="모든 동영상 뮤트 해제"
          secondary="영상이 자동으로 재생되지 않습니다."
          name="unmuteVideo"
        />
        <SwitchRow
          divider
          primary="스포일러 경고 무시"
          name="ignoreSpoilerFilter"
        />
        <SwitchRow divider primary="블러 제거" name="removeBlur" />
        <SwitchRow
          primary="외부 링크 오픈 시 경고 무시"
          secondary="새로고침 후에 적용됩니다."
          name="ignoreExternalLinkWarning"
        />
      </ConfigSection>
    </>
  );
}

export default memo(ArticleCustom);

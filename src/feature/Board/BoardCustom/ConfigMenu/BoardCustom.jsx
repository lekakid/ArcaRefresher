import { memo } from 'react';

import {
  ConfigSection,
  SliderRow,
  SwitchRow,
} from 'core/ConfigMenu/components';

function BoardCustom() {
  return (
    <>
      <ConfigSection title="모양 설정">
        <SliderRow
          divider
          primary="게시판 이용자 너비"
          opacityOnChange={0.6}
          name="userinfoWidth"
        />
        <SwitchRow primary="추천 수 표시" name="rateCount" />
      </ConfigSection>
      <ConfigSection title="동작 설정">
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
      </ConfigSection>
      <ConfigSection title="우클릭 메뉴">
        <SwitchRow
          divider
          primary="우클릭 메뉴 사용"
          name="contextMenuEnabled"
        />
      </ConfigSection>
    </>
  );
}

export default memo(BoardCustom);

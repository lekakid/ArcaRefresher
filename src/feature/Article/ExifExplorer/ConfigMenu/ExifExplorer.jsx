import { memo } from 'react';

import { ConfigSection, SwitchRow } from 'core/ConfigMenu/components';

function ExifExplorer() {
  return (
    <ConfigSection>
      <SwitchRow
        primary="사용"
        secondary="이미지에서 우클릭 메뉴가 활성화됩니다."
        name="contextMenuEnabled"
      />
    </ConfigSection>
  );
}

export default memo(ExifExplorer);

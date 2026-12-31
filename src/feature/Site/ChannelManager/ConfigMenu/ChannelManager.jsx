import { memo } from 'react';

import { ConfigSection, SwitchRow } from 'core/ConfigMenu/components';

function ChannelManager() {
  return (
    <ConfigSection>
      <SwitchRow
        primary="사용"
        secondary="구독 채널 목록을 그룹화 할 수 있습니다."
        name="enabled"
      />
    </ConfigSection>
  );
}

export default memo(ChannelManager);

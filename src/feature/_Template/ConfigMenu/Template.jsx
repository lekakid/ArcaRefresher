import { memo } from 'react';

import { ConfigSection, SwitchRow } from 'core/ConfigMenu/components';

function Template() {
  return (
    <ConfigSection>
      <SwitchRow name="enabled" primary="사용" />
    </ConfigSection>
  );
}

export default memo(Template);

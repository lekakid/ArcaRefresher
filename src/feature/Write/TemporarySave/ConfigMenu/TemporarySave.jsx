import { memo } from 'react';
import { MenuItem } from '@mui/material';

import {
  ConfigSection,
  SelectRow,
  SwitchRow,
} from 'core/ConfigMenu/components';

function TemporarySave() {
  return (
    <ConfigSection>
      <SwitchRow divider primary="사용" name="enabled" />
      <SelectRow divider primary="자동 저장 시간 설정" name="autoSaveTime">
        <MenuItem value={0}>사용 안 함</MenuItem>
        <MenuItem value={60}>1분</MenuItem>
        <MenuItem value={180}>3분</MenuItem>
        <MenuItem value={300}>5분</MenuItem>
        <MenuItem value={600}>10분</MenuItem>
      </SelectRow>
      <SwitchRow
        primary="작성 완료 시 연결된 임시 저장 삭제"
        name="deleteOnCommit"
      />
    </ConfigSection>
  );
}

export default memo(TemporarySave);

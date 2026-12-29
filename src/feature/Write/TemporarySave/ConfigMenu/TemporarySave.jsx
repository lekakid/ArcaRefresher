import { memo } from 'react';
import { List, MenuItem, Paper, Typography } from '@mui/material';

import { SelectRow, SwitchRow } from 'core/ConfigMenu/component';

import info from '../info';

function TemporarySave() {
  return (
    <>
      <Typography variant="subtitle1">{info.name}</Typography>
      <Paper>
        <List disablePadding>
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
        </List>
      </Paper>
    </>
  );
}

export default memo(TemporarySave);

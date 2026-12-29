import { memo } from 'react';
import { List, Paper, Typography } from '@mui/material';

import { SwitchRow } from 'core/ConfigMenu/component';

import info from '../info';

function ChannelManager() {
  return (
    <>
      <Typography variant="subtitle1">{info.name}</Typography>
      <Paper>
        <List disablePadding>
          <SwitchRow
            primary="사용"
            secondary="구독 채널 목록을 그룹화 할 수 있습니다."
            name="enabled"
          />
        </List>
      </Paper>
    </>
  );
}

export default memo(ChannelManager);

import { memo } from 'react';
import { List, Paper, Typography } from '@mui/material';

import { SwitchRow } from 'core/ConfigMenu/component';

import info from '../info';

function Template() {
  return (
    <>
      <Typography variant="subtitle1">{info.name}</Typography>
      <Paper>
        <List disablePadding>
          <SwitchRow name="enabled" primary="사용" />
        </List>
      </Paper>
    </>
  );
}

export default memo(Template);

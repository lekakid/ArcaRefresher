import { memo } from 'react';
import {
  List,
  Paper,
  Typography,
  Box,
  ListItem,
  ListItemText,
  Stack,
} from '@mui/material';

import { KeyIcon } from 'component';
import { SwitchRow } from 'core/ConfigMenu/component';

import info from '../info';

function Base64() {
  return (
    <>
      <Typography variant="subtitle1">{info.name}</Typography>
      <Paper>
        <List disablePadding>
          <SwitchRow primary="사용" name="enabled" />
        </List>
      </Paper>
      <Typography variant="subtitle2">디코딩</Typography>
      <Paper>
        <List disablePadding>
          <SwitchRow
            divider
            primary="자동 복호화"
            secondary="원문이 링크인 코드를 자동으로 복호화합니다."
            name="autoDecode"
          />
          <SwitchRow
            primary="복사된 텍스트 복호화"
            secondary="복사한 텍스트가 복호화 될 것 같으면 맞는 메뉴를 보여줍니다."
            name="clipboardDecode"
          />
        </List>
      </Paper>
      <Typography variant="subtitle2">인코딩</Typography>
      <Paper>
        <List disablePadding>
          <ListItem>
            <Box sx={{ width: '100%' }}>
              <Paper variant="outlined">
                <List disablePadding>
                  <ListItem
                    secondaryAction={
                      <Stack direction="row">
                        <KeyIcon title="Ctrl" />
                        +
                        <KeyIcon title="Space" />
                      </Stack>
                    }
                  >
                    <ListItemText primary="인코딩" />
                  </ListItem>
                </List>
              </Paper>
            </Box>
          </ListItem>
        </List>
      </Paper>
    </>
  );
}

export default memo(Base64);

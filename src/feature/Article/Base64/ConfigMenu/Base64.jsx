import { memo } from 'react';
import { List, Paper, Box, ListItem, ListItemText, Stack } from '@mui/material';

import { KeyIcon } from 'components';
import {
  ConfigSection,
  CustomRow,
  SwitchRow,
} from 'core/ConfigMenu/components';

function Base64() {
  return (
    <>
      <ConfigSection>
        <SwitchRow primary="사용" name="enabled" />
      </ConfigSection>
      <ConfigSection title="디코딩">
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
      </ConfigSection>
      <ConfigSection title="인코딩">
        <CustomRow keywords={['인코딩']}>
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
        </CustomRow>
      </ConfigSection>
    </>
  );
}

export default memo(Base64);

import { memo } from 'react';
import * as React from 'react';
import { useSelector } from 'react-redux';
import {
  Box,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  Paper,
} from '@mui/material';

import { KeyIcon } from 'components';
import {
  ConfigSection,
  CustomRow,
  SelectRow,
} from 'core/ConfigMenu/components';

import info from '../info';
import { getInteractionType, SHIFT_CLICK_SUPPORTED } from '../interactionType';
import { $set } from '../slice';

const label = {
  r: {
    refresher: ['R Click'],
    browser: ['Shift', 'R Click'],
  },
  sr: {
    refresher: ['Shift', 'R Click'],
    browser: ['R Click'],
  },
  cr: {
    refresher: ['Ctrl', 'R Click'],
    browser: ['R Click'],
  },
};

function View() {
  const interactionType = useSelector((state) =>
    getInteractionType(state[info.id].storage.interactionType),
  );

  return (
    <ConfigSection>
      <SelectRow
        primary="메뉴 호출 방식"
        secondary={
          SHIFT_CLICK_SUPPORTED
            ? undefined
            : 'Firefox에서는 Shift + R Click을 쓸 수 없습니다. 조합 키가 필요하면 Ctrl + R Click을 선택해 주세요.'
        }
        value={interactionType}
        action={(value) => $set({ key: 'interactionType', value })}
      >
        <MenuItem value="r">R Click</MenuItem>
        <MenuItem value="sr" disabled={!SHIFT_CLICK_SUPPORTED}>
          Shift + R Click
        </MenuItem>
        <MenuItem value="cr">Ctrl + R Click</MenuItem>
      </SelectRow>
      <CustomRow keywords={['리프레셔 메뉴', '브라우저 메뉴']}>
        <Box sx={{ width: '100%' }}>
          <Paper variant="outlined">
            <List disablePadding>
              <ListItem
                divider
                secondaryAction={
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    {label[interactionType].refresher.map((value, index) => (
                      <React.Fragment key={index}>
                        {index !== 0 && '+'}
                        <KeyIcon title={value} />
                      </React.Fragment>
                    ))}
                  </Box>
                }
              >
                <ListItemText primary="리프레셔 메뉴" />
              </ListItem>
              <ListItem
                secondaryAction={
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    {label[interactionType].browser.map((value, index) => (
                      <React.Fragment key={index}>
                        {index !== 0 && '+'}
                        <KeyIcon title={value} />
                      </React.Fragment>
                    ))}
                  </Box>
                }
              >
                <ListItemText primary="브라우저 메뉴" />
              </ListItem>
            </List>
          </Paper>
        </Box>
      </CustomRow>
    </ConfigSection>
  );
}

View.displayName = `ConfigMenuView(${info.id})`;
export default memo(View);

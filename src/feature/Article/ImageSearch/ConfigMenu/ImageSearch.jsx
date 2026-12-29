import { memo } from 'react';
import { List, MenuItem, Paper, Typography } from '@mui/material';

import { SelectRow, SwitchRow } from 'core/ConfigMenu/component';
import { BACKGROUND, FOREGROUND } from 'func/window';

import info from '../info';

function ImageSearch() {
  return (
    <>
      <Typography variant="subtitle1">{info.name}</Typography>
      <Typography variant="subtitle2">동작 설정</Typography>
      <Paper>
        <List disablePadding>
          <SwitchRow
            divider
            primary="사용"
            secondary="이미지에서 우클릭 메뉴가 활성화됩니다."
            name="contextMenuEnabled"
          />
          <SelectRow divider primary="검색 결과 창을 여는 방식" name="openType">
            <MenuItem value={FOREGROUND}>새 창으로</MenuItem>
            <MenuItem value={BACKGROUND}>백그라운드 창으로</MenuItem>
          </SelectRow>
          <SwitchRow
            divider
            primary="원본 이미지로 검색"
            secondary="검색 속도가 하락하지만 좀 더 정확한 이미지를 찾을 수도 있습니다."
            name="searchBySource"
          />
          <SelectRow
            divider
            primary="구글 이미지 검색 방식"
            name="searchGoogleMethod"
          >
            <MenuItem value="lens">구글 렌즈</MenuItem>
            <MenuItem value="source">소스 검색</MenuItem>
          </SelectRow>
        </List>
      </Paper>
      <Typography variant="subtitle2">사용할 검색 사이트</Typography>
      <Paper>
        <List disablePadding>
          <SwitchRow divider primary="Google" name="showGoogle" />
          <SwitchRow divider primary="Yandex" name="showYandex" />
          <SwitchRow divider primary="SauceNao" name="showSauceNao" />
          <SwitchRow divider primary="IQDB" name="showIqdb" />
          <SwitchRow divider primary="Ascii2D" name="showAscii2D" />
          <SwitchRow divider primary="TraceMoe" name="showTraceMoe" />
          <SwitchRow divider primary="ImgOps" name="showImgOps" />
          <SwitchRow divider primary="TinEye" name="showTinEye" />
        </List>
      </Paper>
    </>
  );
}

export default memo(ImageSearch);

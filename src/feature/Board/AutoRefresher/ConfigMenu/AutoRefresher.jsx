import { memo } from 'react';
import { List, MenuItem, Paper, Typography } from '@mui/material';

import { SelectRow, SwitchRow } from 'core/ConfigMenu/component';
import info from '../info';

function AutoRefresher() {
  return (
    <>
      <Typography variant="subtitle1">{info.name}</Typography>
      <Paper>
        <List disablePadding>
          <SelectRow divider primary="갱신 시간 설정" name="countdown">
            <MenuItem value={0}>사용 안 함</MenuItem>
            <MenuItem value={5}>5초</MenuItem>
            <MenuItem value={10}>10초</MenuItem>
            <MenuItem value={20}>20초</MenuItem>
            <MenuItem value={30}>30초</MenuItem>
            <MenuItem value={60}>1분</MenuItem>
          </SelectRow>
          <SelectRow
            divider
            primary="최대 갱신 스킵 시간"
            secondary="이 시간만큼 게시물 갱신이 없으면 반드시 새로고침합니다."
            name="maxTime"
          >
            <MenuItem value={-1}>사용 안 함</MenuItem>
            <MenuItem value={60}>1분</MenuItem>
            <MenuItem value={120}>2분</MenuItem>
            <MenuItem value={300}>5분</MenuItem>
            <MenuItem value={600}>10분</MenuItem>
          </SelectRow>
          <SwitchRow
            divider
            primary="게시물 조회 중에도 갱신"
            secondary="단, 1페이지를 확실히 보장할 수 있을 때만 동작합니다."
            name="refreshOnArticle"
          />
          <SelectRow primary="갱신 애니메이션 위치" name="progressPos">
            <MenuItem value="hidden">숨김</MenuItem>
            <MenuItem value="bottom left">왼쪽 아래</MenuItem>
            <MenuItem value="bottom right">오른쪽 아래</MenuItem>
            <MenuItem value="top left">왼쪽 위</MenuItem>
            <MenuItem value="top right">오른쪽 위</MenuItem>
          </SelectRow>
        </List>
      </Paper>
    </>
  );
}

export default memo(AutoRefresher);

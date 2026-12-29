import { memo } from 'react';
import { useSelector } from 'react-redux';
import { Collapse, List, Paper, Typography } from '@mui/material';

import { SwitchRow } from 'core/ConfigMenu/component';

import info from '../info';

function MediaBlocker() {
  const blockAll = useSelector((state) => state[info.id].storage.blockAll);

  return (
    <>
      <Typography variant="subtitle1">{info.name}</Typography>
      <Paper>
        <List disablePadding>
          <SwitchRow
            divider
            primary="모든 게시물의 이미지 차단"
            name="blockAll"
          />
          <Collapse in={!blockAll}>
            <SwitchRow
              divider
              primary="삭제된 게시물 이미지 차단"
              secondary="채널 관리자 전용"
              name="blockDeleted"
            />
            <SwitchRow
              primary="신고된 게시물 이미지 차단"
              secondary="채널 관리자 전용, 이동 전 페이지가 신고 목록 일 때 동작합니다."
              name="blockReported"
            />
          </Collapse>
        </List>
      </Paper>
    </>
  );
}

export default memo(MediaBlocker);

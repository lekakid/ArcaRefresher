import { memo } from 'react';
import { List, MenuItem, Paper, Typography } from '@mui/material';

import { SelectRow, SwitchRow } from 'core/ConfigMenu/component';

import info from '../info';

function CommentCustom() {
  return (
    <>
      <Typography variant="subtitle1">{info.name}</Typography>
      <Typography variant="subtitle2">모양 설정</Typography>
      <Paper>
        <List disablePadding>
          <SwitchRow
            divider
            primary="장문 댓글 바로보기"
            secondary="4줄 이상 작성된 댓글을 바로 펼쳐봅니다."
            name="unfoldLongComment"
          />
          <SwitchRow
            divider
            primary="댓글 *수정됨 표시"
            name="modifiedIndicator"
          />
          <SwitchRow
            divider
            primary="댓글 입력창을 가장 위로 올리기"
            name="reverseComment"
          />
          <SwitchRow
            divider
            primary="음성 댓글 버튼 숨기기"
            name="hideVoiceComment"
          />
        </List>
      </Paper>
      <Typography variant="subtitle2">동작 설정</Typography>
      <Paper>
        <List disablePadding>
          <SwitchRow
            divider
            primary="댓글 접기"
            secondary="게시물 댓글을 접고 댓글 보기 버튼을 추가합니다."
            name="foldComment"
          />
          <SwitchRow
            divider
            primary="넓은 답글 버튼 사용"
            secondary="댓글 어디를 클릭하든 답글창이 열립니다."
            name="wideClickArea"
          />
          <SelectRow primary="댓글 작성키 변경" name="alternativeSubmitKey">
            <MenuItem value="">Enter</MenuItem>
            <MenuItem value="ctrlKey">Ctrl+Enter</MenuItem>
            <MenuItem value="shiftKey">Shift+Enter</MenuItem>
          </SelectRow>
        </List>
      </Paper>
    </>
  );
}

export default memo(CommentCustom);

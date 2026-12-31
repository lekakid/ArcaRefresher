import { useState } from 'react';
import { useDispatch, useSelector, useStore } from 'react-redux';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from '@mui/material';

import info from '../info';
import { closeDialog } from '../slice';
import PreviewContent from './PreviewContent';
import { readRecord } from '../func/record';
import { buildReport, describeValues } from '../func/report';
import { getKstDate } from '../func/schedule';

function readPreview(state) {
  const record = readRecord();
  const { payload, weekly } = buildReport(
    state,
    record,
    getKstDate(Date.now()),
  );
  return {
    payload,
    weekly,
    features: describeValues(state, weekly.values, !!record.weeklySent),
  };
}

// 창을 열 때의 값을 보여준다
function Preview() {
  const store = useStore();
  const [preview] = useState(() => readPreview(store.getState()));

  return <PreviewContent {...preview} />;
}

/** 이 설치본에서 보낼 내용을 보여주는 창 */
export default function PreviewDialog() {
  const dispatch = useDispatch();
  const open = useSelector((state) => state[info.id].dialogOpen);
  const close = () => dispatch(closeDialog());

  return (
    <Dialog
      open={open}
      onClose={close}
      // 설정 창 위에 띄운다
      sx={{ zIndex: (theme) => theme.zIndex.modal + 1 }}
      slotProps={{
        paper: {
          sx: { width: 520, wordBreak: 'keep-all', overflowWrap: 'anywhere' },
        },
      }}
    >
      <DialogTitle>보낼 내용</DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
          익명으로 보냅니다. 이용자나 설치본을 구분하는 정보가 없어, 어제와 오늘
          보낸 내용이 같은 사람의 것인지 알 수 없습니다.
        </Typography>
        <Preview />
      </DialogContent>
      <DialogActions sx={{ borderTop: 1, borderColor: 'divider' }}>
        <Button variant="text" onClick={close}>
          닫기
        </Button>
      </DialogActions>
    </Dialog>
  );
}

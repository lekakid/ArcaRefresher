import { memo, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ListItemText } from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';

import { ConfigSection, BaseRow, SwitchRow } from 'core/ConfigMenu/components';

import info from '../info';
import { $set, openDialog } from '../slice';

function UsageStats() {
  const dispatch = useDispatch();
  const send = useSelector((state) => state[info.id].storage.send === true);

  const setSend = useCallback((value) => $set({ key: 'send', value }), []);

  const handlePreview = useCallback(() => {
    dispatch(openDialog());
  }, [dispatch]);

  return (
    <ConfigSection title="사용 통계">
      <SwitchRow
        divider
        primary="보내기"
        secondary="하루 한 번 익명으로 보냅니다."
        value={send}
        action={setSend}
      />
      <BaseRow
        header={<ListItemText primary="보낼 내용" />}
        onClick={handlePreview}
      >
        <VisibilityIcon />
      </BaseRow>
    </ConfigSection>
  );
}

export default memo(UsageStats);

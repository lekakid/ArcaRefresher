import { useCallback } from 'react';
import PropTypes from 'prop-types';
import { Button } from '@mui/material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';

import { NoticeCard, NOTICE_PRIORITY } from 'component';
import { useReloadConfirm } from 'func/reload';

import useReopenOnUnsaved from './useReopenOnUnsaved';

export default function StorageStoppedCard({ stopped }) {
  const [closed, close] = useReopenOnUnsaved(false);
  const [confirmReload, confirmDialog] = useReloadConfirm();

  const handleRefresh = useCallback(async () => {
    if (await confirmReload()) window.location.reload();
  }, [confirmReload]);

  return (
    <>
      <NoticeCard
        open={stopped && !closed}
        priority={NOTICE_PRIORITY.storageStopped}
        severity="warning"
        icon={<WarningAmberIcon />}
        title="새로고침이 필요합니다"
        actions={
          <>
            <Button variant="text" onClick={close}>
              닫기
            </Button>
            <Button variant="contained" onClick={handleRefresh}>
              새로고침
            </Button>
          </>
        }
      >
        이 탭의 리프레셔가 다른 탭과 버전이 다릅니다. 새로고침하기 전까지 변경한
        내용은 저장되지 않습니다.
      </NoticeCard>
      {confirmDialog}
    </>
  );
}

StorageStoppedCard.propTypes = {
  stopped: PropTypes.bool.isRequired,
};

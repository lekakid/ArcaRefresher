import { GM_info } from '$';
import PropTypes from 'prop-types';
import { Button } from '@mui/material';
import UpdateIcon from '@mui/icons-material/Update';

import { NoticeCard, NOTICE_PRIORITY } from 'component';

export default function UpdateCard({ since, onChangeLog, onClose }) {
  return (
    <NoticeCard
      open
      priority={NOTICE_PRIORITY.update}
      icon={<UpdateIcon />}
      title="리프레셔가 업데이트되었습니다"
      subtitle={`${since} → ${GM_info.script.version}`}
      onClose={onClose}
      actions={
        <Button variant="contained" onClick={onChangeLog}>
          변경사항 보기
        </Button>
      }
    />
  );
}

UpdateCard.propTypes = {
  since: PropTypes.string.isRequired,
  onChangeLog: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

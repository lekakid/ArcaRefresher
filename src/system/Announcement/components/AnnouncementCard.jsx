import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import { Box, Button } from '@mui/material';
import CampaignIcon from '@mui/icons-material/Campaign';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';

import { NoticeCard, NOTICE_PRIORITY } from 'components/Notice';

import { formatDate, isActive } from '../func/notice';
import info from '../info';
import { $markRead } from '../slice';
import useNow from '../useNow';

/** 읽지 않은 공지를 오래된 것부터 하나씩 보여준다 */
export default function AnnouncementCard({ stopped }) {
  const dispatch = useDispatch();
  const { consent, receive, readIds } = useSelector(
    (state) => state[info.id].storage,
  );
  const notices = useSelector((state) => state[info.id].loaded?.notices);
  const ready = useSelector((state) => state[info.id].cardReady);
  const now = useNow();

  const notice =
    consent === true && receive === true && !stopped && ready
      ? notices
          ?.filter((item) => !readIds.includes(item.id) && isActive(item, now))
          .sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt))[0]
      : undefined;

  if (!notice) return null;

  const handleRead = () => dispatch($markRead(notice.id));
  const warning = notice.severity === 'warning';

  return (
    <NoticeCard
      key={notice.id}
      open
      priority={NOTICE_PRIORITY.announcement}
      icon={warning ? <WarningAmberIcon /> : <CampaignIcon />}
      severity={notice.severity}
      title={notice.title}
      subtitle={`리프레셔 공지 · ${formatDate(notice.startAt)}`}
      width={440}
      onClose={handleRead}
      actions={
        <>
          {notice.link && (
            <Button
              variant="text"
              href={notice.link.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleRead}
              // 가운데 버튼으로 연 경우
              onAuxClick={(e) => e.button === 1 && handleRead()}
            >
              {notice.link.label}
            </Button>
          )}
          <Button variant="contained" onClick={handleRead}>
            확인
          </Button>
        </>
      }
    >
      <Box sx={{ maxHeight: '40vh', overflow: 'auto', whiteSpace: 'pre-line' }}>
        {notice.body}
      </Box>
    </NoticeCard>
  );
}

AnnouncementCard.propTypes = {
  stopped: PropTypes.bool.isRequired,
};

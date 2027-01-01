import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import { Box, Button } from '@mui/material';
import CampaignIcon from '@mui/icons-material/Campaign';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';

import { NoticeCard, NOTICE_PRIORITY } from 'components/Notice';

import { formatDate, isActive } from '../func/notice';
import info from '../info';
import { $markRead, $markReadMany, openDialog } from '../slice';
import useNow from '../useNow';
import BundleCard from './BundleCard';

/** 읽지 않은 공지를 보여준다. 여러 개면 카드 하나에 목록으로 모은다. */
export default function AnnouncementCard({ stopped }) {
  const dispatch = useDispatch();
  const { consent, receive, readIds } = useSelector(
    (state) => state[info.id].storage,
  );
  const notices = useSelector((state) => state[info.id].loaded?.notices);
  const ready = useSelector((state) => state[info.id].cardReady);
  const now = useNow();

  const unread =
    consent === true && receive === true && !stopped && ready
      ? notices?.filter(
          (item) => !readIds.includes(item.id) && isActive(item, now),
        )
      : undefined;

  if (!unread?.length) return null;

  if (unread.length > 1) {
    return (
      <BundleCard
        // 최신순
        notices={[...unread].sort(
          (a, b) => Date.parse(b.startAt) - Date.parse(a.startAt),
        )}
        onSelect={(id) => {
          dispatch($markRead(id));
          dispatch(openDialog(id));
        }}
        onOpenList={() => dispatch(openDialog())}
        onReadAll={() => dispatch($markReadMany(unread.map(({ id }) => id)))}
      />
    );
  }

  const [notice] = unread;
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

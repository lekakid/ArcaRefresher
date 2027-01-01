import { useEffect } from 'react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import { Button } from '@mui/material';
import BarChartIcon from '@mui/icons-material/BarChart';

import { NoticeCard, NOTICE_PRIORITY, blockNotices } from 'components/Notice';

import announcementInfo from '../../Announcement/info';
import versionInfo from '../../VersionInfo/info';
import info from '../info';
import { $set, openDialog } from '../slice';

/** 사용 통계를 보낼지 묻는 카드. 답하기 전에는 닫히지 않는다. */
export default function ConsentCard({ stopped }) {
  const dispatch = useDispatch();
  const unanswered = useSelector(
    (state) => state[info.id].storage.send === null,
  );
  const dialogOpen = useSelector((state) => state[info.id].dialogOpen);
  // 공지 알림 동의에 먼저 답한 뒤, 변경사항 창이 닫혀 있을 때 묻는다
  const ready = useSelector(
    (state) =>
      state[announcementInfo.id].storage.receive !== null &&
      !state[versionInfo.id].changeLog.open,
  );

  // '보낼 내용' 창을 가리지 않게 한다
  useEffect(() => {
    if (!dialogOpen) return undefined;
    return blockNotices();
  }, [dialogOpen]);

  const answer = (value) => dispatch($set({ key: 'send', value }));

  return (
    <NoticeCard
      open={unanswered && !stopped && ready}
      priority={NOTICE_PRIORITY.usageStats}
      icon={<BarChartIcon />}
      title="익명 사용 통계를 보내시겠습니까?"
      width={440}
      actions={
        <>
          <Button
            variant="text"
            sx={{ mr: 'auto' }}
            onClick={() => dispatch(openDialog())}
          >
            보낼 내용 보기
          </Button>
          <Button onClick={() => answer(false)}>보내지 않기</Button>
          <Button variant="contained" onClick={() => answer(true)}>
            보내기
          </Button>
        </>
      }
    >
      어떤 기능이 많이 쓰이는지 파악해 리프레셔를 개선하는 데 씁니다. 하루 한 번
      자동으로 보냅니다.
      <br />
      <br />
      설정의 데이터 관리 &gt; 사용 통계에서 언제든 바꿀 수 있습니다.
    </NoticeCard>
  );
}

ConsentCard.propTypes = {
  stopped: PropTypes.bool.isRequired,
};

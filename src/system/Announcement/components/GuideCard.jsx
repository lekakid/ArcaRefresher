import { GM_info } from '$';
import { useEffect } from 'react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import { Button } from '@mui/material';
import CampaignIcon from '@mui/icons-material/Campaign';

import { NoticeCard, NOTICE_PRIORITY } from 'components/Notice';

import { compare } from '../../VersionInfo/func';
import versionInfo from '../../VersionInfo/info';
import info from '../info';
import { $set, openDialog } from '../slice';

// 변경사항 창이 열려 있거나 곧 자동으로 열리는지 확인
function selectChangeLogPending(state) {
  const { changeLog, storage } = state[versionInfo.id];
  const { type, diff } = compare(
    GM_info.script.version,
    storage.checkedVersion,
  );
  return changeLog.open || (diff > 0 && type >= storage.notiLevel);
}

/** 공지사항이 있다는 것을 처음 한 번 알리는 카드 */
export default function GuideCard({ stopped }) {
  const dispatch = useDispatch();
  const guided = useSelector((state) => state[info.id].storage.guided);
  const dialogOpen = useSelector((state) => state[info.id].dialogOpen);
  const changeLogPending = useSelector(selectChangeLogPending);

  const close = () => dispatch($set({ key: 'guided', value: true }));

  // 설정에서 연 경우를 포함해 공지사항 창을 열었으면 안내하지 않는다
  useEffect(() => {
    if (!dialogOpen || guided || stopped) return;
    dispatch($set({ key: 'guided', value: true }));
  }, [dialogOpen, guided, stopped, dispatch]);

  return (
    <NoticeCard
      open={!guided && !stopped && !changeLogPending}
      priority={NOTICE_PRIORITY.announcement}
      icon={<CampaignIcon />}
      title="리프레셔 공지를 알림으로 받을 수 있습니다"
      width={440}
      onClose={close}
      actions={
        <Button variant="contained" onClick={() => dispatch(openDialog())}>
          공지사항 열기
        </Button>
      }
    >
      공지사항을 이용하려면 접속 정보 제공에 동의해야 합니다. 동의하면 1분마다
      자동으로 접속해 새 공지를 알리며, 공지사항 창에서 알림을 끄면 열 때만
      접속합니다.
      <br />
      <br />
      설정의 버전 정보 &gt; 공지사항에서 언제든 열 수 있습니다.
    </NoticeCard>
  );
}

GuideCard.propTypes = {
  stopped: PropTypes.bool.isRequired,
};

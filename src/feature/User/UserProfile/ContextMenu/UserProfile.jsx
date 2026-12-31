import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import AssignmentIcon from '@mui/icons-material/Assignment';
import PersonIcon from '@mui/icons-material/Person';
import SearchIcon from '@mui/icons-material/Search';

import { USER_CONTEXT_TARGET } from 'constants/selector';
import { ContextMenuItem } from 'core/ContextMenu/components';
import { useContextMenu } from 'core/ContextMenu/hooks';
import { useSnackbarAlert } from 'core/SnackbarAlert';
import { useContent } from 'core/ContentCollector';
import { ArcaUser, getTargetUser } from 'func/user';

import { open } from 'func/window';
import info from '../info';

const profileUrl = 'https://arca.live/u/@';

function UserProfile() {
  const setSnack = useSnackbarAlert();

  const { channel } = useContent();
  const { contextRange, openType } = useSelector(
    (store) => store[info.id].storage,
  );

  const target = useContextMenu(
    USER_CONTEXT_TARGET[contextRange] ?? USER_CONTEXT_TARGET.nickname,
  );

  const data = useMemo(() => {
    const user = getTargetUser(target);
    // 유동 제외
    return user?.type === ArcaUser.TYPE_IP ? null : user;
  }, [target]);

  const handleProfile = () => {
    open(`${profileUrl}${data.toString().replace('#', '/')}`, openType);
  };

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(`@${data.toString()}`);
      setSnack({ type: 'success', msg: '이용자 ID를 복사했습니다.' });
    } catch (error) {
      setSnack({ type: 'error', msg: '클립보드 액세스 권한이 없습니다.' });
      console.error(error);
    }
  };

  const handleSearchAll = async () => {
    open(
      `https://arca.live/b/breaking?target=nickname&keyword=${
        data.toString().split('#')[0]
      }`,
      openType,
    );
  };

  const handleSearchChannel = async () => {
    open(
      `https://arca.live/b/${channel.id}?target=nickname&keyword=${
        data.toString().split('#')[0]
      }`,
      openType,
    );
  };

  if (!data) return null;
  return (
    <>
      <ContextMenuItem
        icon={<PersonIcon />}
        primary="사용자 정보"
        usage={[info.id, 'profile']}
        shortKey="KeyQ"
        onClick={handleProfile}
      />
      <ContextMenuItem
        icon={<AssignmentIcon />}
        primary="멘션 아이디 복사"
        usage={[info.id, 'copyId']}
        shortKey="KeyC"
        onClick={handleCopyId}
      />
      <ContextMenuItem
        icon={<SearchIcon />}
        primary="채널 내 검색"
        usage={[info.id, 'searchChannel']}
        shortKey="KeyF"
        onClick={handleSearchChannel}
      />
      <ContextMenuItem
        icon={<SearchIcon />}
        primary="종합속보 검색"
        usage={[info.id, 'searchAll']}
        shortKey="KeyG"
        onClick={handleSearchAll}
      />
    </>
  );
}

export default UserProfile;

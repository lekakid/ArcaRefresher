import { GM_info } from '$';
import { useCallback, memo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Box, ListItemText, MenuItem } from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CoffeeIcon from '@mui/icons-material/Coffee';
import FavoriteIcon from '@mui/icons-material/Favorite';
import ForumIcon from '@mui/icons-material/Forum';
import GitHubIcon from '@mui/icons-material/GitHub';

import {
  ConfigSection,
  BaseRow,
  CustomRow,
  SelectRow,
} from 'core/ConfigMenu/components';
import RefresherIcon from 'core/ConfigMenu/internal/RefresherIcon';
import { StartTimingNotice } from 'core/StartTiming/component';
import {
  getFullName,
  switchInstance,
  useInstances,
} from 'system/SingleInstance/instances';
import { openDialog as openAnnouncement } from 'system/Announcement/slice';
import { ConfirmDialog, useAsk } from 'components';
import { COMMENT_LOSS_WARNING, isWritingComment } from 'func/site';
import { SUPPORT_URL } from 'constants/link';

import Paragraphs from '../Paragraphs';
import info from '../info';
import { $setCheckedVersion, $setNotiLevel, openChangeLog } from '../slice';
import { TYPE_MINOR, TYPE_NONE, TYPE_PATCH, compare } from '../func';
import LinkTiles from './LinkTiles';

const contactLinks = [
  {
    Icon: ForumIcon,
    iconSx: { bgcolor: 'primary.main', color: 'primary.contrastText' },
    name: '아카 리프레셔 채널',
    description: '문의와 오류 제보',
    url: 'https://arca.live/b/namurefresher',
  },
  {
    Icon: GitHubIcon,
    // 다크 테마에서는 원이 배경에 묻히지 않게 색을 뒤집는다
    iconSx: (theme) =>
      theme.palette.mode === 'dark'
        ? { bgcolor: '#f6f8fa', color: '#24292f' }
        : { bgcolor: '#24292f', color: '#fff' },
    name: 'GitHub',
    description: '소스 코드',
    url: 'https://github.com/lekakid/ArcaRefresher',
  },
];

const sponsorLinks = [
  {
    Icon: CoffeeIcon,
    iconSx: { bgcolor: '#ffdd00', color: '#222' },
    name: 'Buy Me a Coffee',
    description: '커피 한 잔 후원',
    url: SUPPORT_URL,
  },
  {
    Icon: FavoriteIcon,
    iconSx: { bgcolor: '#fce7f3', color: '#bf3989' },
    name: 'GitHub Sponsors',
    description: 'GitHub 계정으로 후원',
    url: 'https://github.com/sponsors/lekakid',
  },
];

const chevron = <ChevronRightIcon sx={{ color: 'text.secondary' }} />;

function VersionInfo() {
  const dispatch = useDispatch();

  const { lastVersion, checkedVersion, notiLevel } = useSelector(
    (state) => state[info.id].storage,
  );
  const instances = useInstances();
  const [confirm, confirmDialog] = useAsk(ConfirmDialog);
  const selectable = instances.items.length > 1 && !!instances.runningId;

  const handleInstance = useCallback(
    async (e) => {
      const id = e.target.value;
      if (id === instances.runningId) return;

      const result = await confirm({
        title: '실행할 리프레셔를 바꾸시겠습니까?',
        content: (
          <Paragraphs
            lines={[
              '변경하면 페이지가 새로고침됩니다.',
              isWritingComment() && COMMENT_LOSS_WARNING,
            ]}
          />
        ),
        buttonList: [
          { label: '취소', value: false, key: 'Escape', variant: 'text' },
          { label: '변경', value: true, variant: 'contained' },
        ],
      });
      if (result) switchInstance(id);
    },
    [instances.runningId, confirm],
  );

  const handleChangeLog = useCallback(() => {
    const { version } = GM_info.script;
    dispatch(openChangeLog(checkedVersion));
    // 다운그레이드와 저장 중단 상태에서는 확인 처리하지 않는다
    if (lastVersion === version && compare(version, checkedVersion).diff > 0) {
      dispatch($setCheckedVersion(version));
    }
  }, [lastVersion, checkedVersion, dispatch]);

  const handleNotiLevel = useCallback(
    (e) => {
      dispatch($setNotiLevel(e.target.value));
    },
    [dispatch],
  );

  const handleAnnouncement = useCallback(() => {
    dispatch(openAnnouncement());
  }, [dispatch]);

  return (
    <>
      <StartTimingNotice />
      <ConfigSection>
        <CustomRow
          divider
          keywords={['버전', '아카 리프레셔', GM_info.script.version]}
          sx={{ gap: 2, py: 1.5 }}
        >
          <Box
            sx={{
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
              width: 48,
              height: 48,
              borderRadius: '50%',
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
            }}
          >
            <RefresherIcon width={32} height={32} />
          </Box>
          <ListItemText
            sx={{ overflowWrap: 'anywhere' }}
            primary="아카 리프레셔"
            secondary={`버전 ${GM_info.script.version}`}
          />
        </CustomRow>
        <BaseRow
          divider
          header={<ListItemText primary="변경사항" />}
          onClick={handleChangeLog}
        >
          {chevron}
        </BaseRow>
        <BaseRow
          divider
          header={<ListItemText primary="공지사항" />}
          onClick={handleAnnouncement}
        >
          {chevron}
        </BaseRow>
        <SelectRow
          divider={selectable}
          primary="업데이트 알림"
          secondary="업데이트되면 변경사항 창을 엽니다."
          value={notiLevel}
          onChange={handleNotiLevel}
        >
          <MenuItem value={TYPE_NONE}>알리지 않음</MenuItem>
          <MenuItem value={TYPE_MINOR}>기능 업데이트만</MenuItem>
          <MenuItem value={TYPE_PATCH}>모든 업데이트</MenuItem>
        </SelectRow>
        {selectable && (
          <SelectRow
            primary="실행할 리프레셔"
            value={instances.runningId}
            onChange={handleInstance}
          >
            {instances.items.map((item) => (
              <MenuItem key={item.id} value={item.id}>
                {getFullName(item)}
              </MenuItem>
            ))}
          </SelectRow>
        )}
      </ConfigSection>
      <LinkTiles title="문의" items={contactLinks} />
      <LinkTiles title="후원" items={sponsorLinks} />
      {confirmDialog}
    </>
  );
}

export default memo(VersionInfo);

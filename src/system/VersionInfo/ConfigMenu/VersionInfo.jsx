import { GM_info, GM_openInTab } from '$';
import { useCallback, memo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Box, Typography, ListItemText, MenuItem } from '@mui/material';
import CampaignIcon from '@mui/icons-material/Campaign';
import GitHubIcon from '@mui/icons-material/GitHub';
import HelpIcon from '@mui/icons-material/Help';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import VisibilityIcon from '@mui/icons-material/Visibility';

import {
  ConfigSection,
  BaseRow,
  SelectRow,
  SwitchRow,
} from 'core/ConfigMenu/components';
import { StartTimingNotice } from 'core/StartTiming/component';
import {
  getFullName,
  switchInstance,
  useInstances,
} from 'system/SingleInstance/instances';
import { openDialog as openAnnouncement } from 'system/Announcement/slice';
import usageInfo from 'system/UsageStats/info';
import {
  $set as $setUsage,
  openDialog as openUsagePreview,
} from 'system/UsageStats/slice';
import { ConfirmDialog, useAsk } from 'components';
import { COMMENT_LOSS_WARNING, isWritingComment } from 'func/comment';

import Paragraphs from '../Paragraphs';
import info from '../info';
import { $setCheckedVersion, $setNotiLevel, openChangeLog } from '../slice';
import { TYPE_MINOR, TYPE_NONE, TYPE_PATCH, compare } from '../func';

function VersionInfo() {
  const dispatch = useDispatch();

  const { lastVersion, checkedVersion, notiLevel } = useSelector(
    (state) => state[info.id].storage,
  );
  const sendUsage = useSelector(
    (state) => state[usageInfo.id].storage.send === true,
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

  const setSendUsage = useCallback(
    (value) => $setUsage({ key: 'send', value }),
    [],
  );

  const handleUsagePreview = useCallback(() => {
    dispatch(openUsagePreview());
  }, [dispatch]);

  const handleVisitChannel = useCallback(() => {
    GM_openInTab('https://arca.live/b/namurefresher');
  }, []);

  const handleVisitGithub = useCallback(() => {
    GM_openInTab('https://github.com/lekakid/ArcaRefresher');
  }, []);

  const handleVisitCoffeeBuyMe = useCallback(() => {
    GM_openInTab('https://www.buymeacoffee.com/kinglekakid');
  }, []);

  const handleVisitGithubSponsors = useCallback(() => {
    GM_openInTab('https://github.com/sponsors/lekakid');
  }, []);

  return (
    <>
      <StartTimingNotice />
      <ConfigSection>
        <BaseRow
          divider
          header={<ListItemText primary="버전" />}
          onClick={handleChangeLog}
        >
          <Box sx={{ minWidth: 160, textAlign: 'right' }}>
            <Typography>{GM_info.script.version}</Typography>
          </Box>
        </BaseRow>
        <SelectRow
          divider={selectable}
          primary="업데이트 알림 수준"
          value={notiLevel}
          onChange={handleNotiLevel}
        >
          <MenuItem value={TYPE_NONE}>알리지 않음</MenuItem>
          <MenuItem value={TYPE_MINOR}>기능 업데이트 마다</MenuItem>
          <MenuItem value={TYPE_PATCH}>핫픽스 업데이트 마다</MenuItem>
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
      <ConfigSection title="사용 통계">
        <SwitchRow
          divider
          primary="보내기"
          value={sendUsage}
          action={setSendUsage}
        />
        <BaseRow
          header={<ListItemText primary="보낼 내용" />}
          onClick={handleUsagePreview}
        >
          <VisibilityIcon />
        </BaseRow>
      </ConfigSection>
      <ConfigSection title="문의">
        <BaseRow
          divider
          header={<ListItemText primary="공지사항" />}
          onClick={handleAnnouncement}
        >
          <CampaignIcon />
        </BaseRow>
        <BaseRow
          divider
          header={<ListItemText primary="아카리프레셔 채널 (문의 접수)" />}
          onClick={handleVisitChannel}
        >
          <HelpIcon />
        </BaseRow>
        <BaseRow
          header={<ListItemText primary="Github" />}
          onClick={handleVisitGithub}
        >
          <GitHubIcon />
        </BaseRow>
      </ConfigSection>
      <ConfigSection title="후원">
        <BaseRow
          divider
          header={<ListItemText primary="Buy Me a Coffee" />}
          onClick={handleVisitCoffeeBuyMe}
        >
          <OpenInNewIcon />
        </BaseRow>
        <BaseRow
          header={<ListItemText primary="Github Sponsors" />}
          onClick={handleVisitGithubSponsors}
        >
          <OpenInNewIcon />
        </BaseRow>
      </ConfigSection>
      {confirmDialog}
    </>
  );
}

export default memo(VersionInfo);

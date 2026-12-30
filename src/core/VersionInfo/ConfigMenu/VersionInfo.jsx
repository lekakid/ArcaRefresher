import { GM_info, GM_openInTab } from '$';
import { useCallback, memo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Box, Typography, ListItemText, MenuItem } from '@mui/material';
import GitHubIcon from '@mui/icons-material/GitHub';
import HelpIcon from '@mui/icons-material/Help';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';

import { ConfigSection, BaseRow, SelectRow } from 'core/ConfigMenu/component';

import info from '../info';
import { $setCheckedVersion, $setNotiLevel, openChangeLog } from '../slice';
import { TYPE_MINOR, TYPE_NONE, TYPE_PATCH, compare } from '../func';

function VersionInfo() {
  const dispatch = useDispatch();

  const { lastVersion, checkedVersion, notiLevel } = useSelector(
    (state) => state[info.id].storage,
  );

  const handleChangeLog = useCallback(() => {
    const { version } = GM_info.script;
    dispatch(openChangeLog(checkedVersion));
    // 다운그레이드와 저장 중단 상태의 알림은 건드리지 않는다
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
          primary="업데이트 알림 수준"
          value={notiLevel}
          onChange={handleNotiLevel}
        >
          <MenuItem value={TYPE_NONE}>알리지 않음</MenuItem>
          <MenuItem value={TYPE_MINOR}>기능 업데이트 마다</MenuItem>
          <MenuItem value={TYPE_PATCH}>핫픽스 업데이트 마다</MenuItem>
        </SelectRow>
      </ConfigSection>
      <ConfigSection title="문의">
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
    </>
  );
}

export default memo(VersionInfo);

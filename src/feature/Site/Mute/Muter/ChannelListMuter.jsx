import { useLayoutEffect } from 'react';
import { useSelector } from 'react-redux';
import { GlobalStyles } from '@mui/material';

import { FULL_LOADED } from 'constants/selector';
import { useChannelNames } from 'core/ChannelName';
import { getSlug } from 'core/ChannelName/parse';
import { useLoadChecker } from 'core/LoadChecker';

import { matchChannel } from '../func';
import info from '../info';

const MUTED_CLASS = 'ARMute-channel';

const channelListStyles = (
  <GlobalStyles
    styles={{
      [`.board-list .board-item.${MUTED_CLASS}`]: {
        display: 'none !important',
      },
    }}
  />
);

const isChannelList = () => /^\/channels\/?$/.test(window.location.pathname);

function ChannelListMuter() {
  const fullLoaded = useLoadChecker(FULL_LOADED);

  const channelFilter = useSelector((state) => state[info.id].storage.channel);
  const channelNames = useChannelNames();

  // 채널 목록 페이지 뮤트
  useLayoutEffect(() => {
    if (!fullLoaded || !isChannelList()) return undefined;

    const regex = new RegExp(channelFilter.join('|') || '(?!)');
    const mutedItems = [
      ...document.querySelectorAll('.board-list .board-item'),
    ].filter((item) => {
      const title = item.querySelector('a.title');
      if (!title) return false;

      const channel = {
        slug: getSlug(title),
        name: title.dataset.channelName,
      };
      return matchChannel(regex, channel, channelNames);
    });
    mutedItems.forEach((item) => item.classList.add(MUTED_CLASS));

    return () => {
      mutedItems.forEach((item) => item.classList.remove(MUTED_CLASS));
    };
  }, [fullLoaded, channelFilter, channelNames]);

  return isChannelList() ? channelListStyles : null;
}

export default ChannelListMuter;

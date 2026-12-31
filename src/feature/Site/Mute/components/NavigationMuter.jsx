import { useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';

import { NAVIGATION_LOADED, NAVIGATION_MENU } from 'constants/selector';
import { useChannelNames } from 'core/ChannelName';
import { useLoadChecker } from 'core/LoadChecker';

import { MENU_ITEMS, muteMenuItems } from '../func';
import { filterSelector } from '../selector';

function NavigationMuter() {
  const navLoaded = useLoadChecker(NAVIGATION_LOADED);

  const filter = useSelector(filterSelector);
  const channelNames = useChannelNames();
  const navRef = useRef(null);

  // 채널 상단 메뉴 뮤트
  useEffect(() => {
    if (!navLoaded) return;

    if (!navRef.current)
      navRef.current = document.querySelector(NAVIGATION_MENU);

    const nav = navRef.current;
    if (!nav) return;

    const muteChannel = () =>
      muteMenuItems(nav.querySelectorAll(MENU_ITEMS), {
        channel: filter.channel,
        channelNames,
      });

    const unmuteChannel = () => {
      nav.querySelectorAll(MENU_ITEMS).forEach((channel) => {
        channel.style.removeProperty('display');
      });
    };

    muteChannel();
    window.addEventListener('load', muteChannel);
    return () => {
      window.removeEventListener('load', muteChannel);
      unmuteChannel();
    };
  }, [navLoaded, filter.channel, channelNames]);

  return null;
}

export default NavigationMuter;

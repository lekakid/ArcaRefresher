import { useEffect } from 'react';
import { useDispatch } from 'react-redux';

import { EVENT_BOARD_REFRESH } from 'constants/event';
import {
  CHANNEL_TITLE_LOADED,
  FULL_LOADED,
  NAVIGATION_LOADED,
} from 'constants/selector';
import { useLoadChecker } from 'core/LoadChecker';

import { addNames, loadNames } from './cache';
import { collectIcon } from './icon';
import { getSlug, readMenuName, toNames } from './parse';

// 방문한 페이지에서 [slug, 이름] 목록을 읽는 함수들

const readMenu = () =>
  [
    ...document.querySelectorAll('nav li.nav-item.dropdown a.dropdown-item'),
  ].map((a) => [getSlug(a), readMenuName(a)]);

// 모음 게시판의 채널 배지. 글머리 배지는 주소에 query가 있어 getSlug에서 걸러진다.
const readBadges = () =>
  [...document.querySelectorAll('.vrow a.badge[href^="/b/"][title]')].map(
    (a) => [getSlug(a), a.title],
  );

// 현재 페이지의 채널 slug. 채널 페이지가 아니면 null
const getCurrentSlug = () => {
  const slug = window.location.pathname.match(/^\/b\/([^/]+)/)?.[1];
  return slug && slug !== 'my' ? slug : null;
};

const readCurrentChannel = () => {
  const slug = getCurrentSlug();
  const title = document.querySelector('.board-title .title');
  return slug ? [[slug, title?.dataset.channelName]] : [];
};

const readChannelList = () => {
  if (!/^\/channels\/?$/.test(window.location.pathname)) return [];

  return [
    ...document.querySelectorAll('.board-item a.title[data-channel-name]'),
  ].map((a) => [getSlug(a), a.dataset.channelName]);
};

function collect(dispatch, read) {
  try {
    addNames(dispatch, toNames(read()));
  } catch (error) {
    console.warn('[ChannelName] 채널 이름을 읽지 못했습니다.', error);
  }
}

function ChannelName() {
  const dispatch = useDispatch();

  const navLoaded = useLoadChecker(NAVIGATION_LOADED);
  const titleLoaded = useLoadChecker(CHANNEL_TITLE_LOADED);
  const fullLoaded = useLoadChecker(FULL_LOADED);

  useEffect(() => {
    loadNames(dispatch);
  }, [dispatch]);

  useEffect(() => {
    if (navLoaded) collect(dispatch, readMenu);
  }, [dispatch, navLoaded]);

  useEffect(() => {
    if (titleLoaded) collect(dispatch, readCurrentChannel);
  }, [dispatch, titleLoaded]);

  useEffect(() => {
    if (!fullLoaded) return undefined;

    const collectBadges = () => collect(dispatch, readBadges);

    collectBadges();
    collect(dispatch, readChannelList);
    const slug = getCurrentSlug();
    if (slug) collectIcon(slug);
    window.addEventListener(EVENT_BOARD_REFRESH, collectBadges);
    return () => window.removeEventListener(EVENT_BOARD_REFRESH, collectBadges);
  }, [dispatch, fullLoaded]);

  return null;
}

export default ChannelName;

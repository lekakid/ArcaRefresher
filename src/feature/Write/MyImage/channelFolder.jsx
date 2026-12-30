import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { refreshChannelNames, useChannelNames } from 'core/ChannelName';
import { getCurrentSlug } from 'core/ChannelName/page';

import info from './info';

/**
 * 폴더 이름이 현재 채널의 slug와 같은지 확인합니다. 채널 페이지가 아니면 false입니다.
 * @param {string} folder
 */
export function isCurrentChannelSlug(folder) {
  const slug = getCurrentSlug();
  return slug !== null && slug === folder;
}

/**
 * 창이 열려 있고 이름을 모르는 채널 폴더가 있으면 채널 이름을 갱신합니다.
 * @param {boolean} open    폴더를 보여주는 창이 열려 있는지
 */
export function useRefreshChannelFolderNames(open) {
  const dispatch = useDispatch();
  const { channelFolders } = useSelector((state) => state[info.id].storage);
  const channelNames = useChannelNames();
  const unknown = channelFolders.some(
    (folder) => !Object.hasOwn(channelNames, folder),
  );

  useEffect(() => {
    if (open && unknown) refreshChannelNames(dispatch);
  }, [dispatch, open, unknown]);
}

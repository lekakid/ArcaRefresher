import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { refreshChannelNames } from 'core/ChannelName';

import info from './info';
import {
  NavigationMuter,
  BoardMuter,
  ChannelListMuter,
  SidebarMuter,
  ArticleMuter,
  CommentMuter,
  ToastMuter,
  RelayChatMuter,
} from './components';

export default function Mute() {
  const dispatch = useDispatch();
  const hasChannelFilter = useSelector(
    (state) => state[info.id].storage.channel.length > 0,
  );

  // 채널 이름으로도 뮤트할 수 있도록 이름표를 갱신
  useEffect(() => {
    if (hasChannelFilter) refreshChannelNames(dispatch);
  }, [dispatch, hasChannelFilter]);

  return (
    <>
      <NavigationMuter />
      <BoardMuter />
      <ChannelListMuter />
      <SidebarMuter />
      <ArticleMuter />
      <CommentMuter />
      <ToastMuter />
      <RelayChatMuter />
    </>
  );
}

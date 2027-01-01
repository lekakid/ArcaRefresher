import { useSelector } from 'react-redux';

import AnnouncementCard from './components/AnnouncementCard';
import AnnouncementDialog from './components/AnnouncementDialog';
import GuideCard from './components/GuideCard';
import info from './info';
import useAutoCheck from './useAutoCheck';
import useNoticeCache from './useNoticeCache';
import useStopped from './useStopped';

export default function Announcement() {
  const notify = useSelector((state) => {
    const { consent, receive } = state[info.id].storage;
    return consent === true && receive === true;
  });
  const cacheRead = useSelector((state) => state[info.id].cacheRead);
  const stopped = useStopped();

  useNoticeCache(stopped);
  useAutoCheck(notify && !stopped && cacheRead);

  return (
    <>
      <AnnouncementCard stopped={stopped} />
      <AnnouncementDialog />
      <GuideCard stopped={stopped} />
    </>
  );
}

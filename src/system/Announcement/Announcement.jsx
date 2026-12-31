import { useSelector } from 'react-redux';

import AnnouncementCard from './components/AnnouncementCard';
import AnnouncementDialog from './components/AnnouncementDialog';
import ConsentDialog from './components/ConsentDialog';
import info from './info';
import useAutoCheck from './useAutoCheck';
import useNoticeCache from './useNoticeCache';
import useStopped from './useStopped';

export default function Announcement() {
  const receive = useSelector(
    (state) => state[info.id].storage.receive === true,
  );
  const cacheRead = useSelector((state) => state[info.id].cacheRead);
  const stopped = useStopped();

  useNoticeCache(stopped);
  useAutoCheck(receive && !stopped && cacheRead);

  return (
    <>
      <AnnouncementCard stopped={stopped} />
      <AnnouncementDialog />
      <ConsentDialog stopped={stopped} />
    </>
  );
}

import { useSelector } from 'react-redux';

import AnnouncementCard from './components/AnnouncementCard';
import AnnouncementDialog from './components/AnnouncementDialog';
import ConsentDialog from './components/ConsentDialog';
import info from './info';
import useAutoCheck from './useAutoCheck';
import useStopped from './useStopped';

export default function Announcement() {
  const receive = useSelector(
    (state) => state[info.id].storage.receive === true,
  );
  const stopped = useStopped();

  useAutoCheck(receive && !stopped);

  return (
    <>
      <AnnouncementCard stopped={stopped} />
      <AnnouncementDialog />
      <ConsentDialog stopped={stopped} />
    </>
  );
}

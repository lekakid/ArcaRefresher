import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { setUsageRecording } from 'store/usage';

import useStopped from '../Announcement/useStopped';
import ConsentCard from './components/ConsentCard';
import PreviewDialog from './components/PreviewDialog';
import { resetRecord } from './func/record';
import info from './info';
import useReporter from './useReporter';

export default function UsageStats() {
  const send = useSelector((state) => state[info.id].storage.send);
  const stopped = useStopped();
  const enabled = send === true && !stopped;

  useEffect(() => {
    setUsageRecording(enabled);
    return () => setUsageRecording(false);
  }, [enabled]);

  useEffect(() => {
    if (send === false && !stopped) resetRecord();
  }, [send, stopped]);

  useReporter(enabled);

  return (
    <>
      <ConsentCard stopped={stopped} />
      <PreviewDialog />
    </>
  );
}

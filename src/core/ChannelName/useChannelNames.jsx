import { useSelector } from 'react-redux';

import info from './info';

/**
 * 지금까지 모은 채널 이름표를 받아옵니다.
 * @returns {Object<string, string>} slug -> 채널 이름
 */
export default function useChannelNames() {
  return useSelector((state) => state[info.id].names);
}

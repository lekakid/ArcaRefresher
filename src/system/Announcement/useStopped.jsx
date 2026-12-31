import { GM_info } from '$';
import { useSelector } from 'react-redux';

import versionInfo from '../VersionInfo/info';

/** 다른 버전의 탭이 열려 저장이 중단된 탭인지 확인합니다. */
export function selectStopped(state) {
  return state[versionInfo.id].storage.lastVersion !== GM_info.script.version;
}

export default function useStopped() {
  return useSelector(selectStopped);
}

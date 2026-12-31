// 저장 설정이 있는 모듈 목록. 다른 앱 코드를 import하지 않는다.

const modules = new Map();

/**
 * 모듈을 등록합니다. sync가 없는 모듈은 동기화하지 않고, stats가 없는 모듈은 통계에 넣지 않습니다.
 * portable이 false인 모듈은 설정 파일로 내보내거나 가져오지 않습니다.
 */
export function registerModule({
  id,
  name,
  defaultStorage,
  migrations,
  minVersion,
  sync,
  stats,
  portable = true,
}) {
  modules.set(id, {
    id,
    name,
    defaultStorage,
    migrations,
    minVersion,
    sync,
    stats,
    portable,
  });
}

export function getModules() {
  return [...modules.values()];
}

// 저장 설정이 있는 모듈 목록. 다른 앱 코드를 import하지 않는다.

const modules = new Map();

/**
 * 모듈을 등록합니다. sync가 없는 모듈은 동기화하지 않습니다.
 */
export function registerModule({ id, defaultStorage, updater, sync }) {
  modules.set(id, { id, defaultStorage, updater, sync });
}

export function getModules() {
  return [...modules.values()];
}

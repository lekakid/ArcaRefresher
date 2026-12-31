// 모듈 id와 화면에 보일 이름
import { REMOVED_MODULES } from 'store/sync/removed';

const moduleInfos = import.meta.glob(
  [
    '/src/core/*/info.jsx',
    '/src/system/*/info.jsx',
    '/src/feature/*/*/info.jsx',
    '!/src/feature/_*/**',
  ],
  { eager: true, import: 'default' },
);
const moduleNames = new Map(
  Object.values(moduleInfos).map(({ id, name }) => [id, name]),
);

/** 지금 있는 모듈의 id */
export const MODULE_IDS = new Set(moduleNames.keys());

/**
 * 모듈 이름. 제거된 모듈도 찾으며, 모르는 id는 그대로 반환합니다.
 */
export function getModuleName(id) {
  if (moduleNames.has(id)) return moduleNames.get(id);
  return Object.hasOwn(REMOVED_MODULES, id) ? REMOVED_MODULES[id] : id;
}

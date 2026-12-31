// 데이터 정리. 더 쓰지 않는 저장 데이터를 찾아 지운다.
import { GM_deleteValue, GM_getValue, GM_listValues } from '$';

import { MODULE_IDS } from 'func/moduleInfo';

import {
  flushPendingWrites,
  getIncompatibleData,
  getModifiedTimes,
  parseBackupKey,
  setModifiedTimes,
} from './storage';
import { checkBlocked } from './sync/importFile';
import {
  SYNC_EXCLUDED_KEY,
  SYNC_STATE_KEY,
  isLocalKey,
  readLocal,
  writeLocal,
} from './sync/localData';
import { getSourceKeys } from './sync/migrate';
import { getModules } from './sync/registry';
import { REMOVED_MODULES, REMOVED_SETTINGS } from './sync/removed';

const has = (value, key) =>
  value !== null && typeof value === 'object' && Object.hasOwn(value, key);

const isRemoved = (id) => Object.hasOwn(REMOVED_MODULES, id);

const readExcluded = () => {
  const ids = readLocal(SYNC_EXCLUDED_KEY);
  return Array.isArray(ids) ? ids : [];
};

// 저장이 막힌 모듈과 그 모듈의 변환에 필요한 키
function getProtectedIds() {
  const blocked = new Set(getIncompatibleData().map(({ key }) => key));
  const sources = getModules()
    .filter(({ id }) => blocked.has(id))
    .flatMap(getSourceKeys);
  return new Set([...blocked, ...sources]);
}

/**
 * 지울 수 있는 데이터를 찾습니다. 저장값을 바꾸지 않습니다.
 * @param {Object} state store의 state
 * @return {{modules: {id: string, keys: string[]}[], settings: {id: string, keys: string[]}[], backups: string[], unknown: string[]}}
 *   unknown은 알 수 없어 지우지 않는 키
 */
export function findCleanupTargets(state) {
  const kept = getProtectedIds();
  const modules = new Map();
  const backups = [];
  const unknown = [];
  const addModule = (id) => {
    if (!modules.has(id)) modules.set(id, []);
    return modules.get(id);
  };

  GM_listValues()
    .filter((key) => !isLocalKey(key))
    .forEach((key) => {
      const { id, version } = parseBackupKey(key);
      if (isRemoved(id)) {
        if (!kept.has(id)) addModule(id).push(key);
      } else if (!MODULE_IDS.has(id)) {
        unknown.push(key);
      } else if (version !== undefined && !kept.has(id)) {
        backups.push(key);
      }
    });

  // 저장값 없이 동기화 기록만 남은 모듈
  [
    ...Object.keys(getModifiedTimes()),
    ...Object.keys(readLocal(SYNC_STATE_KEY)?.base ?? {}),
    ...readExcluded(),
  ]
    .filter((id) => isRemoved(id) && !kept.has(id))
    .forEach(addModule);

  const settings = Object.entries(REMOVED_SETTINGS).flatMap(([id, removed]) => {
    if (kept.has(id)) return [];

    const stored = GM_getValue(id);
    const current = state[id]?.storage;
    const keys = removed.filter((key) => has(stored, key) || has(current, key));
    return keys.length > 0 ? [{ id, keys }] : [];
  });

  return {
    modules: [...modules].map(([id, keys]) => ({ id, keys })),
    settings,
    backups,
    unknown,
  };
}

/**
 * 지울 데이터의 내용을 읽습니다.
 */
export function readCleanupData(state, { modules, settings, backups }) {
  const keys = [...modules.flatMap((module) => module.keys), ...backups];

  return Object.fromEntries([
    ...keys.map((key) => [key, GM_getValue(key)]),
    ...settings.map(({ id, keys: names }) => {
      const stored = { ...state[id]?.storage, ...GM_getValue(id) };
      return [
        id,
        Object.fromEntries(names.map((name) => [name, stored[name]])),
      ];
    }),
  ]);
}

// 두 목록에 모두 있는 id와 키
const intersect = (shown, found) =>
  shown.flatMap(({ id, keys }) => {
    const other = found.find((item) => item.id === id);
    if (!other) return [];
    return [{ id, keys: keys.filter((key) => other.keys.includes(key)) }];
  });

function forgetSyncRecords(ids) {
  if (ids.length === 0) return;
  setModifiedTimes(Object.fromEntries(ids.map((id) => [id, undefined])));

  const state = readLocal(SYNC_STATE_KEY);
  if (state?.base && ids.some((id) => Object.hasOwn(state.base, id))) {
    const base = { ...state.base };
    ids.forEach((id) => delete base[id]);
    writeLocal(SYNC_STATE_KEY, { ...state, base });
  }

  const excluded = readExcluded();
  if (ids.some((id) => excluded.includes(id))) {
    writeLocal(
      SYNC_EXCLUDED_KEY,
      excluded.filter((id) => !ids.includes(id)),
    );
  }
}

/**
 * 보여 준 대상 가운데 지금도 지울 수 있는 것만 지웁니다.
 * 저장이 중지된 탭이면 ImportError('blocked')를 던집니다.
 * @param {Object} store   redux store
 * @param {Object} targets findCleanupTargets의 결과
 */
export function applyCleanup(store, targets) {
  checkBlocked();

  const found = findCleanupTargets(store.getState());
  const modules = intersect(targets.modules, found.modules);
  const settings = intersect(targets.settings, found.settings);
  const backups = targets.backups.filter((key) => found.backups.includes(key));

  // 저장값만 지우면 열린 탭이 되살리므로 액션으로 모든 탭에서 지운다.
  settings
    .filter(({ keys }) => keys.length > 0)
    .forEach(({ id, keys }) => {
      store.dispatch({ type: `${id}/$removeKeys`, payload: keys });
    });
  [...modules.flatMap(({ keys }) => keys), ...backups].forEach((key) => {
    GM_deleteValue(key);
  });
  forgetSyncRecords(modules.map(({ id }) => id));
  flushPendingWrites();
}

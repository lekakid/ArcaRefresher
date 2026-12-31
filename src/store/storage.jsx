import { GM_deleteValue, GM_getValue, GM_listValues, GM_setValue } from '$';
import { createSyncChannel } from './channel';
import {
  INSTALL_ID_KEY,
  MODIFIED_AT_KEY,
  forgetSyncBase,
  isLocalKey,
  readLocal,
  writeLocal,
} from './sync/localData';
import { getTargetKeys, isEqual } from './sync/merge';
import { getModules } from './sync/registry';

/**
 * 이 설치본의 ID를 반환합니다. 없으면 만들어 저장합니다.
 */
export function getInstallId() {
  let id = GM_getValue(INSTALL_ID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    GM_setValue(INSTALL_ID_KEY, id);
  }
  return id;
}

// 버전 불일치 감지에 쓰는 키라 저장을 막으면 안 된다.
const VERSION_INFO_KEY = '__VersionInfo__';

// 이 스크립트보다 높은 버전으로 저장돼 있어 저장하지 않는 키
const incompatibleKeys = new Map();

/**
 * 설정 값을 가져옵니다.
 * @param {string}   key            키 값
 * @param {Object}   defaultValue   값이 없을 시 사용할 기본값
 * @param {function} updater        데이터 업데이트 함수
 * @return {Object}                 저장된 설정 값
 */
export function getValue(key, defaultValue, updater) {
  let value = GM_getValue(key);

  const targetVersion = defaultValue?.version || 0;
  const currentVersion = value?.version || 0;
  if (updater && targetVersion > currentVersion) {
    if (value) {
      GM_setValue(`${key}_v${currentVersion}`, value);
    }
    value = updater(value, defaultValue);
    GM_setValue(key, value);
  }

  if (defaultValue === undefined) return value;

  if (key !== VERSION_INFO_KEY && currentVersion > targetVersion) {
    incompatibleKeys.set(key, {
      key,
      storedVersion: currentVersion,
      knownVersion: targetVersion,
    });
  }
  return { ...defaultValue, ...value };
}

/**
 * 설정 값을 저장합니다.
 * @param {string} key    키 값
 * @param {*} value       저장할 값
 */
export function setValue(key, value) {
  GM_setValue(key, value);
}

/**
 * 설정 값을 지웁니다.
 * @param {string} key    키 값
 */
export function deleteValue(key) {
  GM_deleteValue(key);
}

/**
 * 설정 값을 string으로 반환합니다.
 */
export function exportValues() {
  flushPendingWrites();
  const excluded = getModules()
    .filter(({ portable }) => !portable)
    .map(({ id }) => id);
  const keys = GM_listValues().filter(
    (key) => !isLocalKey(key) && !excluded.includes(key),
  );

  const data = keys.reduce(
    (acc, key) => ({ ...acc, [key]: GM_getValue(key) }),
    {},
  );

  return JSON.stringify(data);
}

/**
 * 모든 설정 값을 초기화합니다. 동기화 연결도 해제합니다.
 */
export function resetValues() {
  cancelPendingWrites();
  const values = GM_listValues();

  values.filter((v) => v !== INSTALL_ID_KEY).forEach((v) => GM_deleteValue(v));
  broadcastStoredValues();
}

// 스크립트가 아는 버전 이하의 백업 중 가장 높은 번호. 없으면 null
function findBackupVersion(key, knownVersion) {
  const prefix = `${key}_v`;
  const versions = GM_listValues()
    .filter((name) => name.startsWith(prefix))
    .map((name) => name.slice(prefix.length))
    .filter((suffix) => /^\d+$/.test(suffix))
    .map(Number)
    .filter((version) => version <= knownVersion);

  return versions.length > 0 ? Math.max(...versions) : null;
}

/**
 * 호환되지 않아 저장하지 않는 키 목록을 반환합니다.
 * @return {{key: string, storedVersion: number, knownVersion: number, backupVersion: (number|null)}[]}
 */
export function getIncompatibleData() {
  return [...incompatibleKeys.values()].map((item) => ({
    ...item,
    backupVersion: findBackupVersion(item.key, item.knownVersion),
  }));
}

// 다른 탭에서 이미 해결한 키를 다시 건드리지 않도록 현재 저장값을 확인한다.
function getUnresolvedData(keys) {
  return keys
    .filter((key) => incompatibleKeys.has(key))
    .map((key) => ({
      ...incompatibleKeys.get(key),
      value: GM_getValue(key),
    }))
    .filter(({ value, knownVersion }) => value?.version > knownVersion);
}

/**
 * 업데이트 전 백업으로 되돌립니다. 백업이 없는 키는 건너뜁니다. 새로고침해야 적용됩니다.
 */
export function restoreBackups(keys) {
  const restored = [];
  getUnresolvedData(keys).forEach(({ key, knownVersion, value }) => {
    const backupVersion = findBackupVersion(key, knownVersion);
    if (backupVersion === null) return;

    GM_setValue(`${key}_v${value.version}`, value);
    GM_setValue(key, GM_getValue(`${key}_v${backupVersion}`));
    restored.push(key);
  });
  forgetSynced(restored);
}

/**
 * 호환되지 않는 데이터를 지웁니다. 백업은 남깁니다. 새로고침해야 적용됩니다.
 */
export function resetIncompatibleData(keys) {
  const ids = getUnresolvedData(keys).map(({ key }) => key);
  ids.forEach((id) => GM_deleteValue(id));
  forgetSynced(ids);
}

// 되돌리거나 지운 설정이 동기화에서 삭제로 퍼지지 않게 한다.
function forgetSynced(ids) {
  forgetSyncBase(ids);
  setModifiedTimes(Object.fromEntries(ids.map((id) => [id, undefined])));
}

const unsavedListeners = new Set();

/**
 * 이 탭에서 바꿨지만 저장하지 못한 액션을 알립니다.
 * listener는 저장 액션을 처리하는 도중에 불리므로 dispatch하지 않아야 합니다.
 * @return {function} 구독 해제 함수
 */
export function subscribeUnsaved(listener) {
  unsavedListeners.add(listener);
  return () => unsavedListeners.delete(listener);
}

const pendingWrites = new Map();

let pageHidden = false;

function scheduleWrite(key, value) {
  clearTimeout(pendingWrites.get(key)?.timer);
  if (pageHidden) {
    pendingWrites.delete(key);
    setValue(key, value);
    return;
  }
  const timer = setTimeout(() => {
    pendingWrites.delete(key);
    setValue(key, value);
  }, 300);
  pendingWrites.set(key, { value, timer });
}

// 아직 저장하지 않은 수정 시각
const pendingTimes = new Map();
let timeTimer;

// 다른 탭이 저장한 시각을 지우지 않도록 최신 값을 읽어 바꾼 것만 덮는다.
function writeModifiedTimes(changes) {
  const times = { ...readLocal(MODIFIED_AT_KEY) };
  changes.forEach(([id, time]) => {
    if (time === undefined) delete times[id];
    else times[id] = time;
  });
  writeLocal(MODIFIED_AT_KEY, times);
}

function flushModifiedTimes() {
  clearTimeout(timeTimer);
  if (pendingTimes.size === 0) return;
  writeModifiedTimes([...pendingTimes]);
  pendingTimes.clear();
}

const modifiedListeners = new Set();

/**
 * 이 탭에서 동기화 대상 설정을 바꾼 것을 알립니다.
 * listener는 저장 액션을 처리하는 도중에 불리므로 dispatch하지 않아야 합니다.
 * @return {function} 구독 해제 함수
 */
export function subscribeModified(listener) {
  modifiedListeners.add(listener);
  return () => modifiedListeners.delete(listener);
}

function recordModified(id) {
  pendingTimes.set(id, Date.now());
  clearTimeout(timeTimer);
  if (pageHidden) flushModifiedTimes();
  else timeTimer = setTimeout(flushModifiedTimes, 300);
  modifiedListeners.forEach((listener) => listener());
}

/**
 * 모듈별 마지막 수정 시각. 아직 저장하지 않은 것도 포함합니다.
 * @return {Object<string, number>}
 */
export function getModifiedTimes() {
  return {
    ...readLocal(MODIFIED_AT_KEY),
    ...Object.fromEntries(pendingTimes),
  };
}

/**
 * 수정 시각을 덮어씁니다. 값이 undefined면 기록을 지웁니다.
 * @param {Object<string, (number|undefined)>} times
 */
export function setModifiedTimes(times) {
  flushModifiedTimes();
  writeModifiedTimes(Object.entries(times));
}

/**
 * 미뤄 둔 저장을 바로 실행합니다.
 */
export function flushPendingWrites() {
  pendingWrites.forEach(({ value, timer }, key) => {
    clearTimeout(timer);
    setValue(key, value);
  });
  pendingWrites.clear();
  flushModifiedTimes();
}

function cancelPendingWrites() {
  pendingWrites.forEach(({ timer }) => clearTimeout(timer));
  pendingWrites.clear();
  clearTimeout(timeTimer);
  pendingTimes.clear();
}

/**
 * 이 탭의 설정이 저장값과 다른지 확인합니다. 다른 탭이 바꾼 것을 받지 못한
 * 탭이 예전 설정으로 동기화하지 않게 합니다.
 */
export function isStateStale(state) {
  flushPendingWrites();
  return getModules().some((module) => {
    const { id, defaultStorage, sync } = module;
    const current = state[id]?.storage;
    if (!sync || !current || isSaveBlocked(id)) return false;

    const value = GM_getValue(id);
    if (value === undefined) return false;

    const stored = { ...defaultStorage, ...value };
    return ['version', ...getTargetKeys(module)].some(
      (key) => !isEqual(stored[key], current[key]),
    );
  });
}

let disabled = false;
const saveBlockedListeners = new Set();

export function disableStorageSync() {
  flushPendingWrites();
  disabled = true;
  saveBlockedListeners.forEach((listener) => listener());
}

/**
 * 버전이 다르거나 데이터가 호환되지 않아 저장하지 않는 상태인지 확인합니다.
 */
export function isSaveBlocked(key) {
  return disabled || incompatibleKeys.has(key);
}

/**
 * 저장이 막히는 순간을 알립니다.
 * @return {function} 구독 해제 함수
 */
export function subscribeSaveBlocked(listener) {
  saveBlockedListeners.add(listener);
  return () => saveBlockedListeners.delete(listener);
}

let syncChannel;

/**
 * 초기화 뒤에, 열린 다른 탭이 예전 상태로 덮어쓰지 않도록 저장값을 보냅니다.
 */
function broadcastStoredValues() {
  getModules().forEach(({ id, defaultStorage, updater }) => {
    try {
      const value = getValue(id, defaultStorage, updater);
      if (isSaveBlocked(id)) return;

      syncChannel?.post({ type: `${id}/$replace`, payload: value });
    } catch (error) {
      console.warn(`[${id}] 바뀐 설정을 다른 탭에 알리지 못함`, error);
    }
  });
}

export function createMonkeySyncMiddleware() {
  const channel = createSyncChannel(getInstallId());
  syncChannel = channel;

  const handleHide = () => {
    pageHidden = true;
    flushPendingWrites();
  };
  window.addEventListener('pagehide', handleHide);
  window.addEventListener('pageshow', () => {
    pageHidden = false;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') handleHide();
    else pageHidden = false;
  });

  return (store) => {
    channel.subscribe((actionMessage) => {
      // 버전이 다름 등으로 동기화 중단
      if (disabled) return;

      const key = actionMessage.type.split('/')[0];
      if (incompatibleKeys.has(key)) return;

      // 동기화 액션 전파
      store.dispatch(actionMessage);

      const slice = store.getState()[key];
      if (pendingWrites.has(key) && slice?.storage) {
        scheduleWrite(key, slice.storage);
      }
    });

    return (next) => (action) => {
      // BroadcastChannel에서 받은 액션인 경우
      if (action.$windowId) return next(action);

      // $액션이 아닌 경우
      if (!action.type.includes('/$')) return next(action);

      const key = action.type.split('/')[0];
      const before = store.getState()[key]?.storage;
      const result = next(action);

      // 버전이 다름 등으로 동기화가 중단됐거나 호환되지 않는 데이터는
      // 화면에만 반영한다
      if (isSaveBlocked(key)) {
        unsavedListeners.forEach((listener) => listener(action));
        return result;
      }

      const currentState = store.getState();

      // 저장소에 저장
      const slice = currentState[key];
      if (slice?.storage) scheduleWrite(key, slice.storage);

      // 동기화 대상 값이 달라졌을 때만 수정 시각을 남긴다.
      const module = getModules().find(({ id }) => id === key);
      if (
        module?.sync &&
        getTargetKeys(module).some(
          (name) => !isEqual(before?.[name], slice?.storage?.[name]),
        )
      ) {
        recordModified(key);
      }

      // BroadcastChannel로 동기화할 액션 전파
      channel.post(action);

      return result;
    };
  };
}

import { GM_deleteValue, GM_getValue, GM_listValues, GM_setValue } from '$';
import { createSyncChannel } from './channel';

// 설치본마다 다른 값이라 내보내기, 가져오기, 초기화, 데이터 정리에서 제외한다.
export const INSTALL_ID_KEY = '__INSTALL_ID__';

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
  const keys = GM_listValues().filter((key) => key !== INSTALL_ID_KEY);

  const data = keys.reduce(
    (acc, key) => ({ ...acc, [key]: GM_getValue(key) }),
    {},
  );

  return JSON.stringify(data);
}

/**
 * string으로 된 설정 값을 받아서 저장 합니다.
 */
export function importValues(JSONString) {
  const data = JSON.parse(JSONString);

  cancelPendingWrites();
  Object.entries(data).forEach(([key, value]) => {
    if (key === INSTALL_ID_KEY) return;
    GM_setValue(key, value);
  });
}

/**
 * 모든 설정 값을 초기화합니다.
 */
export function resetValues() {
  cancelPendingWrites();
  const values = GM_listValues();

  values.filter((v) => v !== INSTALL_ID_KEY).forEach((v) => GM_deleteValue(v));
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
  getUnresolvedData(keys).forEach(({ key, knownVersion, value }) => {
    const backupVersion = findBackupVersion(key, knownVersion);
    if (backupVersion === null) return;

    GM_setValue(`${key}_v${value.version}`, value);
    GM_setValue(key, GM_getValue(`${key}_v${backupVersion}`));
  });
}

/**
 * 호환되지 않는 데이터를 지웁니다. 백업은 남깁니다. 새로고침해야 적용됩니다.
 */
export function resetIncompatibleData(keys) {
  getUnresolvedData(keys).forEach(({ key }) => GM_deleteValue(key));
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

function flushPendingWrites() {
  pendingWrites.forEach(({ value, timer }, key) => {
    clearTimeout(timer);
    setValue(key, value);
  });
  pendingWrites.clear();
}

function cancelPendingWrites() {
  pendingWrites.forEach(({ timer }) => clearTimeout(timer));
  pendingWrites.clear();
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

export function createMonkeySyncMiddleware() {
  const channel = createSyncChannel(getInstallId());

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

      // BroadcastChannel로 동기화할 액션 전파
      channel.post(action);

      return result;
    };
  };
}

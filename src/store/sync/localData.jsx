import { GM_deleteValue, GM_getValue, GM_setValue } from '$';

// 설치본마다 다른 값이라 내보내기, 가져오기, 데이터 정리에서 제외한다.
export const INSTALL_ID_KEY = '__INSTALL_ID__';
// Drive 토큰. 화면과 로그에 남기지 않는다.
export const SYNC_AUTH_KEY = '__SYNC_AUTH__';
// 마지막으로 동기화한 사본
export const SYNC_STATE_KEY = '__SYNC_STATE__';
// 동기화에서 끈 모듈 id
export const SYNC_EXCLUDED_KEY = '__SYNC_EXCLUDED__';
// 모듈별로 설정을 마지막으로 바꾼 시각
export const MODIFIED_AT_KEY = '__MODIFIED_AT__';
// 자동 동기화 상태. 없으면 꺼진 것이다.
export const SYNC_AUTO_KEY = '__SYNC_AUTO__';
// 지난번에 통계를 보낸 뒤 쓴 기능
export const USAGE_KEY = '__USAGE__';
// 통계를 마지막으로 보낸 날짜와 아직 보내지 못한 보고의 번호
export const USAGE_REPORT_KEY = '__USAGE_REPORT__';

const LOCAL_KEYS = [
  INSTALL_ID_KEY,
  SYNC_AUTH_KEY,
  SYNC_STATE_KEY,
  SYNC_EXCLUDED_KEY,
  MODIFIED_AT_KEY,
  SYNC_AUTO_KEY,
  USAGE_KEY,
  USAGE_REPORT_KEY,
];

/**
 * 이 기기에서만 쓰는 키인지 확인합니다.
 */
export function isLocalKey(key) {
  return LOCAL_KEYS.includes(key);
}

export function readLocal(key) {
  return GM_getValue(key);
}

export function writeLocal(key, value) {
  GM_setValue(key, value);
}

export function clearLocal(key) {
  GM_deleteValue(key);
}

/**
 * 모듈의 동기화 기준을 지웁니다. 다음 동기화가 첫 동기화처럼 묻게 되어,
 * 이용자가 지우지 않은 항목을 삭제로 보지 않습니다.
 */
export function forgetSyncBase(ids) {
  const state = readLocal(SYNC_STATE_KEY);
  if (!state?.base || !ids.some((id) => Object.hasOwn(state.base, id))) return;

  const base = { ...state.base };
  ids.forEach((id) => delete base[id]);
  // 원격이 그대로여도 다시 내려받아 비교하게 한다.
  const { revision: _, ...rest } = state;
  writeLocal(SYNC_STATE_KEY, { ...rest, base });
}

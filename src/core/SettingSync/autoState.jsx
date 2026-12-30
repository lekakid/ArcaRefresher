// 자동 동기화 상태의 저장. 값이 없으면 꺼진 것이다.
import {
  SYNC_AUTO_KEY,
  clearLocal,
  readLocal,
  writeLocal,
} from 'store/sync/localData';

/** 이용자가 손대기 전에는 자동 동기화를 다시 하지 않는 오류 */
export const STOP_CODES = ['loggedOut', 'storageFull', 'unsupported', 'noData'];

const REASONS = ['conflict', 'bulk', 'noBase'];

const listeners = new Set();

const notify = () => listeners.forEach((listener) => listener());

/**
 * 이 탭에서 상태를 바꾼 것을 알립니다.
 * @return {function} 구독 해제 함수
 */
export function subscribeAuto(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const isFailure = (failure) =>
  isObject(failure) &&
  typeof failure.code === 'string' &&
  Number.isInteger(failure.count) &&
  Number.isFinite(failure.retryAt);

/**
 * @return {Object|null} 꺼져 있으면 null
 */
export function readAuto() {
  const value = readLocal(SYNC_AUTO_KEY);
  if (!isObject(value)) return null;

  const { checkedAt, times, dirty, heldKey, dismissedKey, failure, stopped } =
    value;
  const held = Array.isArray(value.held)
    ? value.held.filter(
        (item) => typeof item?.id === 'string' && REASONS.includes(item.reason),
      )
    : [];

  return {
    checkedAt: Number.isFinite(checkedAt) ? checkedAt : 0,
    times: isObject(times) ? times : {},
    ...(dirty && { dirty }),
    ...(held.length > 0 && { held }),
    ...(typeof heldKey === 'string' && { heldKey }),
    ...(typeof dismissedKey === 'string' && { dismissedKey }),
    ...(isFailure(failure) && { failure }),
    ...(STOP_CODES.includes(stopped) && { stopped }),
  };
}

function save(value) {
  writeLocal(
    SYNC_AUTO_KEY,
    Object.fromEntries(
      Object.entries(value).filter(([, field]) => field !== undefined),
    ),
  );
  notify();
}

/** 자동 동기화를 켭니다. */
export function createAuto(value) {
  save(value);
}

/**
 * 최신 값에 바꿀 필드만 덮습니다. 그사이 꺼졌으면 쓰지 않습니다.
 * 값이 undefined인 필드는 지웁니다.
 */
export function writeAuto(changes) {
  const current = readAuto();
  if (current) save({ ...current, ...changes });
}

/** 자동 동기화를 끕니다. */
export function clearAuto() {
  clearLocal(SYNC_AUTO_KEY);
  notify();
}

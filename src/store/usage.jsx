import { clearLocal, readLocal, USAGE_KEY, writeLocal } from './sync/localData';

// 통계 전송에 동의한 탭에서만 기록한다. system/UsageStats가 바꾼다.
let recording = false;

const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

/**
 * 기능 사용을 기록할지 정합니다. 처음에는 기록하지 않습니다.
 */
export function setUsageRecording(value) {
  recording = value;
}

/**
 * 이용자가 기능을 썼다고 기록합니다. 썼는지만 남기고 횟수, 시각, 대상은 남기지 않습니다.
 * 통계 전송에 동의하지 않았으면 아무것도 하지 않습니다. 던지지 않습니다.
 * @param {string} id   stats 옵션을 지정한 모듈의 id
 * @param {string} key  stats.use에 적은 키
 */
export function markUsed(id, key) {
  if (!recording) return;

  try {
    const usage = readUsage();
    const name = `${id}.${key}`;
    if (usage[name] === true) return;
    writeLocal(USAGE_KEY, { ...usage, [name]: true });
  } catch (error) {
    // 기록하지 못해도 기능은 동작해야 한다
    console.warn('[Usage] 기능 사용을 기록하지 못했습니다.', error);
  }
}

/**
 * 지난번에 보낸 뒤 쓴 기능
 * @return {Object<string, true>} `모듈 id.키`가 이름인 객체
 */
export function readUsage() {
  const value = readLocal(USAGE_KEY);
  return isObject(value) ? value : {};
}

/**
 * 보낸 기록만 지웁니다. 보내는 동안 새로 쓴 기능은 다음에 보냅니다.
 * @param {Object<string, true>} sent readUsage로 읽어 보낸 값
 */
export function removeUsage(sent) {
  const rest = Object.entries(readUsage()).filter(
    ([name]) => !Object.hasOwn(sent, name),
  );
  if (rest.length === 0) clearLocal(USAGE_KEY);
  else writeLocal(USAGE_KEY, Object.fromEntries(rest));
}

export function clearUsage() {
  clearLocal(USAGE_KEY);
}

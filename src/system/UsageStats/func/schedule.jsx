// 보낼 날짜와 재시도를 정하는 순수 함수

const KST_OFFSET = 9 * 60 * 60 * 1000;
const RETRY_BASE = 10 * 60 * 1000;
export const RETRY_MAX = 6 * 60 * 60 * 1000;

// 다시 보내도 같은 결과가 나오는 응답
const REJECT_STATUS = [400, 413, 422];

/** PC의 시간대와 관계없는 한국 날짜(YYYY-MM-DD) */
export function getKstDate(now) {
  return new Date(now + KST_OFFSET).toISOString().slice(0, 10);
}

/** 날짜가 속한 주의 월요일 */
export function getWeekStart(date) {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  return day.toISOString().slice(0, 10);
}

/** 마지막으로 성공한 날짜와 비교해 그 주의 첫 보고인지 확인합니다. */
export function isFirstOfWeek(today, lastDate) {
  return !lastDate || getWeekStart(today) !== getWeekStart(lastDate);
}

export function isFirstOfMonth(today, lastDate) {
  return !lastDate || today.slice(0, 7) !== lastDate.slice(0, 7);
}

/**
 * 지금 보내야 하는지 확인합니다.
 * @param {{date?: string, rejected?: string, failure?: {retryAt: number}}} record
 */
export function isDue(record, now) {
  const today = getKstDate(now);
  if (record.date === today || record.rejected === today) return false;

  const wait = (record.failure?.retryAt ?? 0) - now;
  // 시계를 되돌려 최대 간격보다 멀어진 시각은 무시한다
  return !(wait > 0 && wait <= RETRY_MAX);
}

export function isSuccess(status) {
  return status === 204;
}

/**
 * 실패한 뒤 기록에 덮어쓸 값. 네트워크 오류는 status가 0입니다.
 */
export function getFailure(record, status, now) {
  if (REJECT_STATUS.includes(status)) {
    return { rejected: getKstDate(now), failure: undefined };
  }

  const count = (record.failure?.count ?? 0) + 1;
  const wait = Math.min(RETRY_BASE * 2 ** (count - 1), RETRY_MAX);
  return { failure: { count, retryAt: now + wait } };
}

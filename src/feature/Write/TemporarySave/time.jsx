const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

/** 마지막 저장 시각. 시각이 없는 이전 글은 저장 시각인 슬롯 키를 쓴다. */
export const getSavedAt = (slot, article) =>
  article.savedAt ?? (Number(slot) || 0);

const formatClock = (date) =>
  date.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });

function formatDay(date, now) {
  const day = `${date.getMonth() + 1}월 ${date.getDate()}일`;
  return date.getFullYear() === now.getFullYear()
    ? day
    : `${date.getFullYear()}년 ${day}`;
}

const isSameDay = (a, b) => a.toDateString() === b.toDateString();

/** 목록과 미리보기의 `시각 · 미디어 N개` */
export const formatMeta = (time, mediaCount) =>
  mediaCount ? `${time} · 미디어 ${mediaCount}개` : time;

/** 저장 버튼 옆에 쓰는 시각. 오늘이 아니면 날짜를 붙인다. */
export function formatSavedAt(time) {
  const date = new Date(time);
  const now = new Date();
  const clock = formatClock(date);
  return isSameDay(date, now) ? clock : `${formatDay(date, now)} ${clock}`;
}

/** 목록에 쓰는 시각 */
export function formatRelative(time) {
  const date = new Date(time);
  const now = new Date();

  if (isSameDay(date, now)) {
    const diff = now - date;
    if (diff < MINUTE) return '방금 전';
    if (diff < HOUR) return `${Math.floor(diff / MINUTE)}분 전`;
    return `${Math.floor(diff / HOUR)}시간 전`;
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(date, yesterday)) return `어제 ${formatClock(date)}`;

  return formatDay(date, now);
}

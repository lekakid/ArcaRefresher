import { GM_info } from '$';

const STORAGE_KEY = 'AR_LATE_START';
export const NOTICE_COUNT = 5;

// 설정을 바꿔 해결할 수 있는 환경에서만 기록하고 안내한다.
function isTarget() {
  return (
    !!navigator.userAgentData?.brands?.some((i) => i.brand === 'Chromium') &&
    GM_info.scriptHandler === 'Tampermonkey'
  );
}

/** 연속으로 늦게 시작한 횟수를 반환합니다. 대상 환경이 아니면 0입니다. */
export function getLateCount() {
  if (!isTarget()) return 0;

  try {
    return Number(localStorage.getItem(STORAGE_KEY)) || 0;
  } catch {
    return 0;
  }
}

export function recordStart(late) {
  if (!isTarget()) return;

  try {
    if (!late) {
      localStorage.removeItem(STORAGE_KEY);
      return;
    }
    const count = Math.min(getLateCount() + 1, NOTICE_COUNT);
    localStorage.setItem(STORAGE_KEY, String(count));
  } catch {
    // 저장이 차단됐거나 용량이 없으면 안내만 포기한다.
  }
}

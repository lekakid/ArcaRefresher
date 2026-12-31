// 화면 아래 알림 카드는 한 번에 하나만 보인다. 숫자가 클수록 먼저 보인다.
export const NOTICE_PRIORITY = {
  storageStopped: 4,
  dataFormat: 3,
  duplicateInstall: 2,
  announcement: 1,
  usageStats: 0,
};

const notices = new Map();
const listeners = new Set();
let blockers = 0;
let topId = null;
let noticeHeight = 0;
let heightOwner = null;

function update() {
  let next = null;
  if (blockers === 0) {
    let highest = -Infinity;
    notices.forEach((priority, id) => {
      if (priority <= highest) return;
      highest = priority;
      next = id;
    });
  }
  if (next === topId) return;

  topId = next;
  listeners.forEach((listener) => listener());
}

export function subscribeNotice(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getTopNoticeId() {
  return topId;
}

/**
 * 열려 있는 알림을 등록합니다.
 * @return {function} 등록 해제 함수
 */
export function registerNotice(id, priority) {
  notices.set(id, priority);
  update();
  return () => {
    notices.delete(id);
    update();
  };
}

/**
 * 확인 창처럼 알림이 가리면 안 되는 화면이 떠 있는 동안 모든 알림을 숨깁니다.
 * @return {function} 해제 함수
 */
export function blockNotices() {
  blockers += 1;
  update();
  return () => {
    blockers -= 1;
    update();
  };
}

function updateHeight(height) {
  if (height === noticeHeight) return;

  noticeHeight = height;
  listeners.forEach((listener) => listener());
}

export function getNoticeHeight() {
  return noticeHeight;
}

/**
 * 보이는 알림 카드의 높이를 알립니다. subscribeNotice로 변경을 구독합니다.
 */
export function setNoticeHeight(id, height) {
  heightOwner = id;
  updateHeight(height);
}

/**
 * 자신이 알린 높이만 0으로 되돌립니다.
 */
export function clearNoticeHeight(id) {
  if (heightOwner !== id) return;

  heightOwner = null;
  updateHeight(0);
}

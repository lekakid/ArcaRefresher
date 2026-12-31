// 바꾸면 업데이트하지 않은 이용자는 공지를 받지 못한다. userscript.meta.js의 connect와 맞춘다.
export const NOTICE_URL =
  'https://arca-refresher-notice.lekakid.workers.dev/v1/notices.json';

export const REQUEST_TIMEOUT = 10 * 1000;
export const CHECK_INTERVAL = 60 * 1000;
export const MAX_CHECK_INTERVAL = 10 * 60 * 1000;
// 여러 탭이 요청을 나누기 위해 마지막 확인 기록을 두는 사이트 localStorage 키
export const CHECK_RECORD_KEY = 'AR_Announcement_check';

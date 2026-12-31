import { GM_info } from '$';

import { compare } from '../../VersionInfo/func';

const MAX_NOTICES = 50;
const MAX_TITLE = 100;
const MAX_BODY = 2000;
const MAX_LABEL = 20;
const DATE_PATTERN =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
const VERSION_PATTERN = /^\d+\.\d+\.\d+$/;
const REPOSITORY_PATH = '/lekakid/ArcaRefresher';

const isObject = (value) =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const isText = (value, max = Infinity) =>
  typeof value === 'string' && value.length <= max;
const isDate = (value) =>
  isText(value) && DATE_PATTERN.test(value) && !Number.isNaN(Date.parse(value));

/**
 * 공지에 넣을 수 있는 링크면 정리한 주소를, 아니면 null을 줍니다.
 */
function parseLinkUrl(value) {
  if (!isText(value)) return null;
  // 사용자 정보, 포트, 역슬래시는 파싱하면 사라지거나 뜻이 바뀌므로 원문에서 거른다
  const authority = value.match(/^https:\/\/([^/?#]*)/)?.[1];
  if (!authority || /[@:\\]/.test(authority)) return null;

  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return null;
    if (url.hostname === 'arca.live') return url.href;
    if (
      url.hostname === 'github.com' &&
      (url.pathname === REPOSITORY_PATH ||
        url.pathname.startsWith(`${REPOSITORY_PATH}/`))
    ) {
      return url.href;
    }
    return null;
  } catch (_) {
    return null;
  }
}

function parseLink(link) {
  if (!isObject(link) || !isText(link.label, MAX_LABEL) || !link.label) {
    return null;
  }
  const url = parseLinkUrl(link.url);
  return url && { label: link.label, url };
}

function parseVersions(versions) {
  if (!isObject(versions)) return null;

  const result = {};
  for (const key of ['min', 'max']) {
    const value = versions[key];
    if (value === undefined) continue;
    if (!isText(value) || !VERSION_PATTERN.test(value)) return null;
    result[key] = value;
  }
  return result;
}

// 아는 필드만 골라 담는다. 잘못된 항목은 null
function parseNotice(item) {
  if (!isObject(item)) return null;

  const { id, title, body, startAt, endAt, severity = 'info' } = item;
  if (!isText(id) || !id) return null;
  if (!isText(title, MAX_TITLE) || !title) return null;
  if (!isText(body, MAX_BODY)) return null;
  if (!isDate(startAt) || !isDate(endAt)) return null;
  if (Date.parse(startAt) >= Date.parse(endAt)) return null;
  if (severity !== 'info' && severity !== 'warning') return null;

  const notice = { id, title, body, startAt, endAt, severity };
  if (item.link !== undefined) {
    notice.link = parseLink(item.link);
    if (!notice.link) return null;
  }
  if (item.versions !== undefined) {
    notice.versions = parseVersions(item.versions);
    if (!notice.versions) return null;
  }
  if (item.channel !== undefined) {
    if (item.channel !== 'release' && item.channel !== 'nightly') return null;
    notice.channel = item.channel;
  }
  return notice;
}

/**
 * 받은 공지 목록을 검사합니다. 잘못된 항목은 건너뜁니다.
 * @throws 목록이 배열이 아닐 때
 */
export function parseNotices(data) {
  if (!Array.isArray(data)) throw new Error('공지 목록이 배열이 아닙니다.');

  const ids = new Set();
  const notices = [];
  data.forEach((item) => {
    const notice = parseNotice(item);
    if (!notice || ids.has(notice.id) || notices.length >= MAX_NOTICES) return;
    ids.add(notice.id);
    notices.push(notice);
  });
  return notices;
}

/** 이 설치본의 버전과 채널이 공지 대상인지 확인합니다. 기간은 보지 않습니다. */
export function isTarget({ versions, channel }) {
  const { version } = GM_info.script;
  // 정식 채널 공지는 나이틀리에도 알린다
  if (channel === 'nightly' && !version.includes('nightly')) return false;
  if (versions?.min && compare(version, versions.min).diff < 0) return false;
  if (versions?.max && compare(version, versions.max).diff > 0) return false;
  return true;
}

/** 지금 이 설치본에 알릴 기간, 버전, 채널의 공지인지 확인합니다. */
export function isActive(notice, now) {
  const { startAt, endAt } = notice;
  if (now < Date.parse(startAt) || now >= Date.parse(endAt)) return false;
  return isTarget(notice);
}

export function formatDate(value) {
  return new Date(value).toLocaleDateString('ko-KR');
}

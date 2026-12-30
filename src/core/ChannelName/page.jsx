/**
 * 현재 페이지의 주소를 읽는 함수 모음
 */

// 현재 페이지의 채널 slug. 채널 페이지가 아니면 null
export function getCurrentSlug() {
  const slug = window.location.pathname.match(/^\/b\/([^/]+)/)?.[1];
  // /b/my는 채널이 아니다.
  return slug && slug !== 'my' ? slug : null;
}

// 현재 페이지가 채널 목록(/channels)인지 여부
export function isChannelListPage() {
  return /^\/channels\/?$/.test(window.location.pathname);
}

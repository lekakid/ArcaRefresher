const [, pageType, slug] = window.location.pathname.split('/');

// 현재 페이지의 채널 slug. 채널 페이지가 아니면 ''
export const channelId = pageType === 'b' ? (slug ?? '') : '';

/** 지금 화면에 적용할 테마의 이름. 채널 테마, 전체 적용 테마 순이며 없으면 '' */
export function getAppliedName({ theme, current }) {
  if (Object.hasOwn(theme, channelId)) return channelId;
  return Object.hasOwn(theme, current) ? current : '';
}

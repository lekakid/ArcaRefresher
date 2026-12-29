/**
 * 채널 주소와 이름을 읽는 순수 함수 모음
 */
const ORIGIN = 'https://arca.live';

// 앞뒤 공백과 끝의 ' 채널'을 뗀다. 값이 없으면 빈 문자열이다.
export function normalizeName(text) {
  return (
    text
      ?.trim()
      .replace(/ 채널$/, '')
      .trim() ?? ''
  );
}

// 링크가 채널 주소(/b/{slug})면 slug, 아니면 null
export function getSlug(anchor) {
  const href = anchor.getAttribute('href');
  if (!href) return null;

  try {
    const { origin, pathname, search, hash } = new URL(href, ORIGIN);
    if (origin !== ORIGIN || search || hash) return null;

    const slug = pathname.match(/^\/b\/([^/]+)\/?$/)?.[1];
    // /b/my는 채널이 아니다.
    return slug && slug !== 'my' ? slug : null;
  } catch (_) {
    return null;
  }
}

// 상단 메뉴 항목의 채널 이름. 구독 채널은 첫 자식 요소에 이름이 있다.
export function readMenuName(anchor) {
  return normalizeName(
    anchor.firstElementChild?.textContent ?? anchor.textContent,
  );
}

// root 안의 채널 아이콘 링크를 slug -> 아이콘 주소로 읽는다.
export function readIcons(root) {
  const icons = new Map();
  root.querySelectorAll('a.channel-icon-link').forEach((anchor) => {
    const slug = getSlug(anchor);
    const src = anchor.querySelector('img.channel-icon')?.getAttribute('src');
    if (!slug || !src || icons.has(slug)) return;

    try {
      icons.set(slug, new URL(src, ORIGIN));
    } catch (_) {
      // 읽을 수 없는 주소는 버린다.
    }
  });
  return icons;
}

// [slug, 이름] 목록을 이름표로 만든다. 한쪽이라도 없으면 버린다.
export function toNames(entries) {
  return Object.fromEntries(
    entries
      .map(([slug, name]) => [slug, normalizeName(name)])
      .filter(([slug, name]) => slug && slug !== '__proto__' && name),
  );
}

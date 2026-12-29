/**
 * 채널 slug를 화면에 표시할 문구로 만듭니다. 저장이나 비교에는 쓰지 않습니다.
 * @param {string} slug                   채널 slug
 * @param {Object<string, string>} names  slug -> 채널 이름
 * @returns {string} 이름을 알면 'slug (이름)', 모르면 slug
 */
export default function toChannelLabel(slug, names) {
  return Object.hasOwn(names, slug) ? `${slug} (${names[slug]})` : slug;
}

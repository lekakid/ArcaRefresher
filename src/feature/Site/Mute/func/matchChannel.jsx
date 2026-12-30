import { normalizeName } from 'core/ChannelName/parse';

/**
 * 채널의 slug나 이름 중 하나라도 정규식에 맞는지 검사합니다.
 * @param {RegExp} regex                    뮤트 조건
 * @param {{slug?: string, name?: string}} channel  화면에서 읽은 값. 없는 쪽은 이름표에서 찾습니다.
 * @param {Object<string, string>} names    slug -> 채널 이름
 * @returns {boolean}
 */
export default function matchChannel(regex, { slug, name }, names) {
  const channelName = normalizeName(name);
  const values = [];

  if (slug) {
    values.push(slug);
  } else if (channelName) {
    // 같은 이름을 쓰는 채널이 여럿일 수 있다.
    values.push(
      ...Object.keys(names).filter((key) => names[key] === channelName),
    );
  }

  if (channelName) {
    values.push(channelName);
  } else if (slug && Object.hasOwn(names, slug)) {
    values.push(names[slug]);
  }

  return values.some((value) => regex.test(value));
}

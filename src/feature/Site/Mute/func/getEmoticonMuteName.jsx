import trimEmotURL from './trimEmotURL';

// 뮤트할 아카콘이면 표시할 이름을, 아니면 undefined를 반환한다.
export default function getEmoticonMuteName(element, { urls, muteAllEmot }) {
  if (muteAllEmot) return '알 수 없음';
  return urls[trimEmotURL(element.src)] || undefined;
}

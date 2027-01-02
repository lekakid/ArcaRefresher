import trimEmotURL from './trimEmotURL';

// 번호를 모를 때 -1을 저장해 두므로 양의 정수만 번호로 본다.
export function isEmoticonId(id) {
  return Number.isInteger(id) && id > 0;
}

// 지연 로드되는 영상은 src 없이 data-src만 있다.
export function readEmoticon(element) {
  const id = Number(element.dataset.id);
  const source = element.getAttribute('src') || element.dataset.src;

  return {
    id: isEmoticonId(id) ? id : undefined,
    url: source ? trimEmotURL(source) : undefined,
  };
}

// emoticonFilter는 filterSelector가 만든 { bundle, url } 맵이다.
export function isMutedEmoticon({ id, url }, emoticonFilter) {
  return (
    (isEmoticonId(id) && Object.hasOwn(emoticonFilter.bundle, id)) ||
    (!!url && Object.hasOwn(emoticonFilter.url, url))
  );
}

export function findMutedBundleId({ id, url }, emoticonStorage) {
  const found = Object.entries(emoticonStorage).find(
    ([, emoticon]) =>
      (isEmoticonId(id) && emoticon.bundle.includes(id)) ||
      (!!url && emoticon.url.includes(url)),
  );

  return found?.[0];
}

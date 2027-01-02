import { getDocument, releaseDocument } from 'func/dom';

import { readEmoticon } from './emoticon';

/**
 * 샵 페이지에서 묶음 이름과 아카콘 목록을 읽는다. idList와 urlList는 같은 순서의 짝이다.
 * 아카콘 목록 API는 보유하지 않은 묶음에 빈 배열을 주므로 쓰지 않는다.
 */
export default async function getEmoticonList(bundleId) {
  const empty = { idList: [], urlList: [], needLogin: false };
  const response = await fetch(`/e/${bundleId}`);
  if (!response.ok) {
    return { ...empty, name: `삭제된 이모티콘 (${bundleId})` };
  }

  if (response.url.includes('/u/login')) {
    return { ...empty, name: `이모티콘 번들 (${bundleId})`, needLogin: true };
  }

  const bundleDocument = getDocument(await response.text());
  const emoticons = [
    ...bundleDocument.querySelectorAll('.emoticons-wrapper [data-id]'),
  ]
    .map(readEmoticon)
    .filter(({ id, url }) => id && url);
  const name = bundleDocument.title;
  releaseDocument(bundleDocument);

  return {
    name,
    idList: emoticons.map(({ id }) => id),
    urlList: emoticons.map(({ url }) => url),
    needLogin: false,
  };
}

import { getDocument, releaseDocument } from 'func/dom';

/** 게시물의 이미지, 영상 주소가 담기는 속성 */
export const URL_ATTRIBUTES = ['src', 'data-src', 'data-originalurl', 'poster'];

export const toUrl = (url) => new URL(url, window.location.origin);

// expires와 key는 항상 한 쌍으로 다룬다. 하나라도 없으면 null이다.
export function getSignature(url) {
  const expires = url.searchParams.get('expires');
  const key = url.searchParams.get('key');
  return expires && key ? { expires, key } : null;
}

export const isSame = (a, b) => a.expires === b.expires && a.key === b.key;

// 주어진 주소는 두고 서명만 바꾼 새 주소를 만든다.
export function sign(url, { expires, key }) {
  const next = toUrl(url);
  next.searchParams.set('expires', expires);
  next.searchParams.set('key', key);
  return next;
}

// 주소 목록을 pathname -> 서명 표로 바꾼다.
export function createTable(addresses) {
  const table = new Map();
  addresses.forEach((address) => {
    if (!address) return;

    let url;
    try {
      url = toUrl(address);
    } catch (_) {
      return;
    }

    const signature = getSignature(url);
    if (!signature) return;

    const stored = table.get(url.pathname);
    if (!stored || Number(signature.expires) > Number(stored.expires)) {
      table.set(url.pathname, signature);
    }
  });
  return table;
}

// 게시물 HTML에서 주소만 읽는다. 파싱한 문서는 현재 문서에 넣지 않는다.
export async function readArticleAddresses(response) {
  const page = getDocument(await response.text());
  const selector = URL_ATTRIBUTES.map(
    (name) => `.article-content [${name}]`,
  ).join(', ');

  const addresses = [...page.querySelectorAll(selector)].flatMap((element) =>
    URL_ATTRIBUTES.map((name) => element.getAttribute(name)),
  );
  releaseDocument(page);

  return addresses;
}

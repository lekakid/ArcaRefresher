import { getDocument, releaseDocument } from 'func/dom';

/** 게시물의 이미지, 영상 주소가 담기는 속성 */
export const URL_ATTRIBUTES = ['src', 'data-src', 'data-originalurl', 'poster'];

// 서명을 다시 받을 때의 시간 제한과 재시도 간격
const REQUEST_TIMEOUT = 30 * 1000;
const RETRY_DELAYS = [1000, 2000];

export const toUrl = (url) => new URL(url, window.location.origin);

// expires와 key는 항상 한 쌍으로 다룬다. 하나라도 없으면 null이다.
export function getSignature(url) {
  const expires = url.searchParams.get('expires');
  const key = url.searchParams.get('key');
  return expires && key ? { expires, key } : null;
}

const isSame = (a, b) => a.expires === b.expires && a.key === b.key;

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

async function readEmoticon(response) {
  const list = await response.json();
  return list.flatMap(({ imageUrl, orig, poster }) => [imageUrl, orig, poster]);
}

/**
 * 만료된 이미지 주소의 서명(expires, key)을 새로 받아 바꿔 주는 갱신기를 만든다.
 * 다운로드 한 번에 하나씩 만들어 쓴다.
 * @returns {{
 *   apply: (url: string|URL) => string|URL,
 *   refresh: (url: string|URL) => Promise<URL|null>,
 * }}
 */
export function createUrlRefresher() {
  const { pathname } = window.location;
  const isEmoticon = pathname.startsWith('/e/');
  const source = isEmoticon
    ? `/api/emoticon/${pathname.replace('/e/', '')}`
    : pathname;

  // 정상으로 받은 pathname -> 서명 표
  let table = null;
  // 다시 요청해도 소용없는 실패를 겪었는지 여부
  let dead = false;

  // 원본 페이지를 다시 받아 표를 교체한다. 실패하면 기존 표를 둔다.
  const load = async () => {
    for (let i = 0; i <= RETRY_DELAYS.length; i += 1) {
      try {
        const response = await fetch(source, {
          cache: 'no-store',
          signal: AbortSignal.timeout(REQUEST_TIMEOUT),
        });
        const { status } = response;

        if (response.ok) {
          const read = isEmoticon ? readEmoticon : readArticleAddresses;
          const next = createTable(await read(response));
          if (next.size === 0) dead = true;
          else table = next;
          return;
        }
        if (status >= 400 && status < 500 && status !== 429) {
          dead = true;
          return;
        }
        console.warn(`[imageUrl] 주소 갱신 실패: HTTP ${status}`);
      } catch (error) {
        console.warn('[imageUrl] 주소 갱신 실패', error);
      }

      if (i < RETRY_DELAYS.length) {
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS[i]));
      }
    }
  };

  const apply = (url) => {
    const target = toUrl(url);
    const stored = table?.get(target.pathname);
    return stored && getSignature(target) ? sign(target, stored) : url;
  };

  const refresh = async (url) => {
    const target = toUrl(url);
    const current = getSignature(target);
    // 서명이 없는 주소는 만료되는 주소가 아니다.
    if (!current) return null;

    // 현재 주소와 다른 서명이 있으면 먼저 써 본다.
    const stored = table?.get(target.pathname);
    if (stored && !isSame(stored, current)) return sign(target, stored);

    // 정상으로 받은 표에 없는 파일은 게시물에서 빠진 것이다.
    if (dead || (table && !stored)) return null;

    await load();

    const next = table?.get(target.pathname);
    return next && !isSame(next, current) ? sign(target, next) : null;
  };

  return { apply, refresh };
}

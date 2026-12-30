import {
  createTable,
  getSignature,
  isSame,
  readArticleAddresses,
  sign,
  toUrl,
} from 'func/imageUrl';

// 서명을 다시 받을 때의 시간 제한과 재시도 간격
const REQUEST_TIMEOUT = 30 * 1000;
const RETRY_DELAYS = [1000, 2000];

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
export default function createUrlRefresher() {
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
        console.warn(`[ImageDownloader] 주소 갱신 실패: HTTP ${status}`);
      } catch (error) {
        console.warn('[ImageDownloader] 주소 갱신 실패', error);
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

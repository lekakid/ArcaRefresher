import { GM_xmlhttpRequest } from '$';

import { getDocument } from 'func/dom';

/**
 * GM_xmlhttpRequest를 Promise로 감싼다.
 * @param {string|URL} url 요청할 주소
 * @param {object} [options]
 * @param {boolean} [options.anonymous] true면 쿠키를 보내지 않는다.
 * @param {AbortSignal} [options.signal] 중단하면 요청을 끊고 signal.reason으로 거부한다.
 */
export function request(
  url,
  {
    method = 'GET',
    timeout = 0,
    responseType,
    data = null,
    onprogress = null,
    headers,
    anonymous = false,
    signal,
  } = {},
) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }

    let handle = null;
    const handleAbort = () => {
      // 먼저 거부해 abort()가 부르는 콜백이 결과를 바꾸지 못하게 한다.
      reject(signal.reason);
      handle?.abort?.();
    };
    const release = () => signal?.removeEventListener('abort', handleAbort);

    handle = GM_xmlhttpRequest({
      url,
      method,
      timeout,
      // Tampermonkey : UTF-8 문서 파싱 관련 버그가 있음
      // AdGuard      : Greasemonkey와 동일하다고 설명하고 있으나 responseText가 빈 값으로 반환 됨
      responseType: responseType === 'document' ? '' : responseType,
      data,
      onprogress,
      ...(headers && { headers }),
      ...(anonymous && { anonymous }),
      onload: (response) => {
        release();
        // 중단한 뒤에 늦게 온 응답은 버린다.
        if (signal?.aborted) return;

        if (responseType === 'document') {
          resolve({
            ...response,
            response: getDocument(response.responseText),
          });
          return;
        }
        resolve(response);
      },
      ontimeout: (error) => {
        release();
        reject(error);
      },
      onerror: (error) => {
        release();
        reject(error);
      },
    });
    signal?.addEventListener('abort', handleAbort, { once: true });
  });
}

// Retry-After(초 또는 HTTP 날짜)를 밀리초로 바꾼다. 없거나 잘못되면 null이다.
export function parseRetryAfter(value) {
  if (!value) return null;
  if (/^\d+$/.test(value)) return Number(value) * 1000;

  const date = Date.parse(value);
  return Number.isNaN(date) ? null : Math.max(date - Date.now(), 0);
}

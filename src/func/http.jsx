import { GM_xmlhttpRequest } from '$';

import { getDocument } from 'func/dom';

// 이어받기에 쓰는 조각 크기와 제한값
const CHUNK_SIZE = 5 * 1024 * 1024;
const CHUNK_TIMEOUT = 120 * 1000;
const MAX_RETRY = 4;
const MAX_RETRY_AFTER = 60 * 1000;

/**
 * GM_xmlhttpRequest를 Promise로 감싼다.
 * @param {string|URL} url 요청할 주소
 * @param {object} [options]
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

// 'responseHeaders' 문자열을 소문자 이름의 객체로 바꾼다.
function parseHeaders(text = '') {
  return Object.fromEntries(
    text
      .split('\n')
      .filter((line) => line.includes(':'))
      .map((line) => {
        const index = line.indexOf(':');
        return [
          line.slice(0, index).trim().toLowerCase(),
          line.slice(index + 1).trim(),
        ];
      }),
  );
}

// Retry-After(초 또는 HTTP 날짜)를 밀리초로 바꾼다. 없거나 잘못되면 null이다.
export function parseRetryAfter(value) {
  if (!value) return null;
  if (/^\d+$/.test(value)) return Number(value) * 1000;

  const date = Date.parse(value);
  return Number.isNaN(date) ? null : Math.max(date - Date.now(), 0);
}

/**
 * downloadBlob을 보류하고 이어가는 컨트롤러를 만든다. downloadBlob 한 번에 하나씩 만들어 쓴다.
 *
 * - pause(): 받던 요청을 끊고 보류한다. 새 요청을 보내지 않는 상태가 되면 true로,
 *   멈추기 전에 받기가 끝나면(성공, 실패 모두) false로 이행한다.
 *   서버의 재시도 대기 중이면 대기가 끝난 뒤에 이행한다.
 * - resume(): 완성된 조각 다음부터 이어받는다.
 *
 * 나머지 속성과 함수는 downloadBlob이 쓴다.
 */
export function createPauser() {
  let paused = false;
  let parked = false;
  let ended = false;
  // 진행 중인 요청의 AbortController
  let controller = null;
  let wake = null;
  const waiters = [];
  const settle = (value) => {
    waiters.splice(0).forEach((resolve) => resolve(value));
  };

  return {
    pause() {
      if (ended) return Promise.resolve(false);
      paused = true;
      if (parked) return Promise.resolve(true);

      return new Promise((resolve) => {
        waiters.push(resolve);
        controller?.abort();
      });
    },
    resume() {
      paused = false;
      parked = false;
      settle(false);
      wake?.();
    },

    get paused() {
      return paused;
    },
    createSignal() {
      controller = new AbortController();
      return controller.signal;
    },
    park() {
      parked = true;
      settle(true);
      return new Promise((resolve) => {
        wake = resolve;
      });
    },
    end() {
      ended = true;
      settle(false);
    },
  };
}

/**
 * 파일을 조각으로 나누어 차례로 받는다. 끊기면 받지 못한 조각부터 이어받는다.
 * @param {string|URL} url 받을 파일의 주소
 * @param {object} [options]
 * @param {(progress: {loaded: number, total: number|null, retrying: boolean}) => void} [options.onProgress]
 *   진행 상황을 알린다. loaded는 파일 전체에서 지금까지 받은 바이트, total은 전체 바이트(모르면 null),
 *   retrying은 재시도를 기다리는 동안 true다. 처음부터 다시 받으면 loaded는 0으로 돌아간다.
 * @param {(url: string|URL) => Promise<string|URL|null>} [options.refreshUrl]
 *   주소가 만료되면(HTTP 410) 현재 주소로 호출한다. 새 주소를 주면 받던 위치부터 이어받고,
 *   null을 주거나 던지면 실패한다. 새 주소로 조각을 하나도 받지 못하고 다시 만료되면 실패한다.
 * @param {ReturnType<typeof createPauser>} [options.pauser]
 *   받기를 보류하고 이어갈 때 쓴다. 보류로 끊긴 요청은 재시도 횟수에 넣지 않고 기다리지도 않으며,
 *   완성된 조각은 유지하고 loaded를 그만큼으로 되돌려 알린다.
 * @returns {Promise<Blob>} 전체 파일
 * @throws {Error} 재시도할 수 없거나 재시도 횟수를 넘긴 경우
 */
export async function downloadBlob(url, options = {}) {
  try {
    return await receiveBlob(url, options);
  } finally {
    options.pauser?.end();
  }
}

async function receiveBlob(url, { onProgress, refreshUrl, pauser }) {
  let source = url;
  // 주소를 바꾼 뒤 아직 조각을 받지 못했는지 여부
  let refreshed = false;
  let parts = [];
  let received = 0;
  let total = null;
  let etag = null;
  let retryCount = 0;
  let restartCount = 0;

  const notify = (loaded, size, retrying = false) =>
    onProgress?.({ loaded, total: size, retrying });

  // 조각을 받는 도중의 이벤트에서 현재까지 받은 양과 전체 크기를 알아낸다.
  const handleProgress = (event) => {
    const { status, loaded } = event;
    // 오류 응답의 본문은 진행률이 아니다.
    if (status && status !== 200 && status !== 206) return;
    if (!(loaded > 0)) return;

    // 200 응답은 처음부터 전체를 보낸다.
    if (status === 200) {
      notify(loaded, event.total > 0 ? event.total : total);
      return;
    }

    let size = total;
    if (size === null) {
      const range = /^bytes \d+-\d+\/(\d+)$/.exec(
        parseHeaders(event.responseHeaders)['content-range'],
      );
      if (range) {
        size = Number(range[1]);
      } else if (event.total > 0 && event.total < CHUNK_SIZE) {
        // 요청한 조각보다 작으면 마지막 조각이다.
        size = received + event.total;
      }
    }
    notify(received + loaded, size);
  };

  while (total === null || received < total) {
    // 확인과 요청 사이에 await가 없어야 보류를 놓치지 않는다.
    while (pauser?.paused) {
      notify(received, total);
      await pauser.park();
    }
    const signal = pauser?.createSignal();

    const end = received + CHUNK_SIZE - 1;
    const requestHeaders = { Range: `bytes=${received}-${end}` };
    if (etag) requestHeaders['If-Range'] = etag;

    let response = null;
    let cause;
    // 끝난 요청에서 늦게 온 진행 이벤트는 버린다.
    let active = true;
    try {
      response = await request(source, {
        responseType: 'blob',
        timeout: CHUNK_TIMEOUT,
        headers: requestHeaders,
        signal,
        ...(onProgress && {
          onprogress: (event) => {
            if (active) handleProgress(event);
          },
        }),
      });
    } catch (error) {
      cause = error;
    }
    active = false;

    // 보류하려고 끊은 요청은 실패로 세지 않는다.
    if (signal?.aborted && cause === signal.reason) continue;

    const status = response?.status ?? 0;
    const headers = parseHeaders(response?.responseHeaders);
    const blob = response?.response;
    let reason = '네트워크 오류 또는 시간 초과';
    let delay = null;
    // 받은 조각을 버리고 처음부터 다시 받아야 하는지 여부
    let restart = false;

    if (status === 200) {
      const length = headers['content-length'];
      const encoding = headers['content-encoding'] ?? 'identity';
      const comparable = length !== undefined && encoding === 'identity';
      if (blob && (!comparable || blob.size === Number(length))) {
        notify(blob.size, blob.size);
        return blob;
      }
      reason = 'HTTP 200 응답의 길이 부족';
    } else if (status === 206) {
      const match = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(headers['content-range']);
      const [start, last, size] = match ? match.slice(1).map(Number) : [];

      if (!match) {
        reason = 'HTTP 206 응답의 Content-Range를 읽을 수 없음';
      } else if (total !== null && size !== total) {
        restart = true;
        reason = '받는 도중 파일 크기가 바뀜';
      } else if (
        start !== received ||
        last < start ||
        last > end ||
        last >= size
      ) {
        reason = 'HTTP 206 응답의 범위가 요청과 다름';
      } else if (blob?.size !== last - start + 1) {
        reason = 'HTTP 206 응답의 길이 부족';
      } else {
        if (total === null) {
          total = size;
          // 약한 ETag는 If-Range에 쓸 수 없다.
          etag = headers.etag?.startsWith('W/') ? null : headers.etag;
        }
        parts.push(blob);
        received += blob.size;
        retryCount = 0;
        refreshed = false;
        notify(received, total);
        continue;
      }
    } else if (status === 416) {
      // 빈 파일은 어떤 범위도 만족할 수 없다.
      if (received === 0 && headers['content-range'] === 'bytes */0') {
        return new Blob([]);
      }
      if (received === 0) throw new Error('HTTP 416');
      restart = true;
      reason = 'HTTP 416';
    } else if (status === 429 || status >= 500) {
      reason = `HTTP ${status}`;
      delay = parseRetryAfter(headers['retry-after']);
      if (delay > MAX_RETRY_AFTER) {
        throw new Error(`${reason} (Retry-After가 너무 김)`);
      }
    } else if (status === 410 && refreshUrl && !refreshed) {
      let next = null;
      try {
        next = await refreshUrl(source);
      } catch (error) {
        cause = error;
      }
      if (!next) throw new Error('HTTP 410', { cause });
      // 받은 조각은 두고 같은 위치부터 바로 이어받는다.
      source = next;
      refreshed = true;
      continue;
    } else if (status !== 0) {
      throw new Error(`HTTP ${status}`);
    }

    if (restart) {
      // 조각이 성공해도 초기화하지 않아 무한 반복을 막는다.
      if (restartCount >= MAX_RETRY) throw new Error(reason);
      restartCount += 1;
      parts = [];
      received = 0;
      total = null;
      etag = null;
      notify(received, total);
      continue;
    }

    if (retryCount >= MAX_RETRY) throw new Error(reason, { cause });
    const wait = delay ?? 1000 * 2 ** retryCount;
    notify(received, total, true);
    await new Promise((resolve) => setTimeout(resolve, wait));
    retryCount += 1;
  }

  return new Blob(parts, { type: parts[0]?.type });
}

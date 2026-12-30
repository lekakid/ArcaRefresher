/**
 * dev 서버의 유저스크립트를 GM API 대용품과 함께 페이지에 주입할 소스로 만든다.
 *
 * 실제 Tampermonkey와 다른 점:
 * - 격리 환경이 없다. 유저스크립트와 페이지가 같은 window를 쓴다.
 * - 저장은 페이지의 localStorage에 접두사를 붙여 한다.
 * - GM_xmlhttpRequest는 페이지와 같은 출처(와 blob:, data:)는 페이지의 fetch로 보내고,
 *   다른 출처는 Node가 대신 보낸다(createRelay). Node가 보내는 요청은 CORS 제한이 없고
 *   responseHeaders에 모든 헤더가 담기지만, 브라우저의 쿠키를 보내지 않는다.
 *   @connect에 없는 도메인은 사용자에게 묻지 않고 실패한다.
 *   진행률(onprogress), 시간 초과, 중단(abort, onabort)은 흉내 낸다.
 * - GM_openInTab으로 연 탭에는 유저스크립트가 주입되지 않는다.
 */
export const STORAGE_PREFIX = '__gm:';
/** createRelay가 돌려준 함수를 페이지에 연결할 때 쓰는 window의 이름 */
export const RELAY_NAME = '__gmRelay';

const MAX_REDIRECTS = 20;
const REDIRECT_STATUSES = [301, 302, 303, 307, 308];

function isConnectable(connect, { protocol, hostname }) {
  if (protocol !== 'http:' && protocol !== 'https:') return false;
  return connect.some((entry) => {
    const domain = entry.toLowerCase();
    return (
      domain === '*' || hostname === domain || hostname.endsWith(`.${domain}`)
    );
  });
}

/**
 * 페이지의 GM_xmlhttpRequest 대신 Node에서 요청을 보낸다. 탭마다 하나씩 만든다.
 * 브라우저의 요청 차단은 Node의 요청을 잡지 못하므로, 리디렉션을 직접 따라가며
 * 매 단계를 allowRequest와 allowResponse에 확인한다.
 *
 * 돌려주는 함수는 메시지 하나를 받고, 거부하지 않는다.
 * - { op: 'open', id, url, method, headers, body(base64 또는 null) }
 *     → { status, statusText, finalUrl, responseHeaders } 또는 { error }
 * - { op: 'read', id } → { chunk(base64) }, { done: true } 또는 { error }
 * - { op: 'abort', id } → {}
 * abortAll()은 남은 요청을 모두 끊는다.
 */
export function createRelay({ connect, allowRequest, allowResponse }) {
  const requests = new Map();
  // open보다 먼저 도착한 abort
  const abortedEarly = new Set();

  const send = async (message, signal) => {
    let url = new URL(message.url);
    let method = String(message.method ?? 'GET').toUpperCase();
    let body =
      message.body == null ? null : Buffer.from(message.body, 'base64');
    const headers = new Headers(message.headers ?? {});
    // Range 요청의 Accept-Encoding: identity는 브라우저처럼 Node의 fetch가 넣는다.

    for (let redirects = 0; ; redirects += 1) {
      if (!isConnectable(connect, url)) {
        throw new Error(`@connect에 없는 도메인: ${url.hostname || url.href}`);
      }
      const info = { url, resourceType: 'Fetch' };
      if (!(await allowRequest({ ...info, method }))) {
        throw new Error(`차단한 요청: ${method} ${url.host}${url.pathname}`);
      }
      const response = await fetch(url, {
        method,
        headers,
        body,
        signal,
        redirect: 'manual',
      });
      const allowed = allowResponse({
        ...info,
        status: response.status,
        mitigated: response.headers.has('cf-mitigated'),
      });
      if (!allowed) {
        await response.body?.cancel();
        throw new Error(`차단한 응답: ${url.host}${url.pathname}`);
      }

      const location = response.headers.get('location');
      if (!REDIRECT_STATUSES.includes(response.status) || location === null) {
        return { response, url };
      }
      await response.body?.cancel();
      if (redirects >= MAX_REDIRECTS) {
        throw new Error('리디렉션이 너무 많습니다.');
      }

      const next = new URL(location, url);
      const toGet =
        ([301, 302].includes(response.status) && method === 'POST') ||
        (response.status === 303 && method !== 'GET' && method !== 'HEAD');
      if (toGet) {
        method = 'GET';
        body = null;
        [...headers.keys()]
          .filter((name) => name.startsWith('content-'))
          .forEach((name) => headers.delete(name));
      }
      if (next.origin !== url.origin) {
        headers.delete('authorization');
        headers.delete('cookie');
      }
      url = next;
    }
  };

  const open = async (message) => {
    const { id } = message;
    if (abortedEarly.delete(id)) throw new Error('중단한 요청입니다.');
    // abort가 찾을 수 있게 처음 기다리기 전에 등록한다.
    const request = { controller: new AbortController(), reader: null };
    requests.set(id, request);

    const { response, url } = await send(message, request.controller.signal);
    request.controller.signal.throwIfAborted();
    request.reader = response.body?.getReader() ?? null;
    return {
      status: response.status,
      statusText: response.statusText,
      finalUrl: url.href,
      responseHeaders: [...response.headers]
        .map(([name, value]) => `${name}: ${value}\r\n`)
        .join(''),
    };
  };

  const read = async ({ id }) => {
    const request = requests.get(id);
    if (!request) throw new Error('없는 요청입니다.');
    const result = await request.reader?.read();
    request.controller.signal.throwIfAborted();
    if (!result || result.done) {
      requests.delete(id);
      return { done: true };
    }
    return { chunk: Buffer.from(result.value).toString('base64') };
  };

  const abort = ({ id }) => {
    const request = requests.get(id);
    if (!request) abortedEarly.add(id);
    else {
      requests.delete(id);
      request.controller.abort();
    }
    return {};
  };

  const operations = { open, read, abort };
  const relay = async (message) => {
    try {
      return await operations[message.op](message);
    } catch (error) {
      requests.get(message.id)?.controller.abort();
      requests.delete(message.id);
      const cause = error.cause?.message || error.cause?.code;
      return {
        error: cause ? `${error.message}: ${cause}` : String(error.message),
      };
    }
  };
  relay.abortAll = () => {
    requests.forEach(({ controller }) => controller.abort());
    requests.clear();
  };
  return relay;
}

// 함수의 소스를 그대로 페이지에 넣으므로 바깥 변수를 참조하면 안 된다.
function bootstrap(prefix, relayName, version, userscript) {
  // noframes, match 흉내
  if (window.top !== window || window.location.hostname !== 'arca.live') return;
  if (window.location.pathname.startsWith('/api/')) return;

  const GM_getValue = (key, defaultValue) => {
    const value = localStorage.getItem(prefix + key);
    return value === null ? defaultValue : JSON.parse(value);
  };
  const GM_setValue = (key, value) => {
    if (value === undefined) localStorage.removeItem(prefix + key);
    else localStorage.setItem(prefix + key, JSON.stringify(value));
  };
  const GM_deleteValue = (key) => localStorage.removeItem(prefix + key);
  const GM_listValues = () =>
    Object.keys(localStorage)
      .filter((key) => key.startsWith(prefix))
      .map((key) => key.slice(prefix.length));
  const GM_info = { script: { name: 'Arca Refresher', version } };
  const GM_openInTab = (url) => {
    window.open(url, '_blank', 'noopener');
  };
  // btoa에 넘길 문자열은 나눠 만든다. 큰 배열을 한 번에 펼치면 스택이 넘친다.
  const toBase64 = (bytes) => {
    const parts = [];
    for (let i = 0; i < bytes.length; i += 0x8000) {
      parts.push(
        String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)),
      );
    }
    return btoa(parts.join(''));
  };
  const fromBase64 = (text) => {
    const binary = atob(text);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes;
  };

  // 두 경로 모두 { status, statusText, finalUrl, responseHeaders, read, close }를 돌려준다.
  // read는 다음 본문 조각을 주고 끝이면 undefined를 준다.
  const sendByFetch = async (url, { method, headers, data }, signal) => {
    const response = await fetch(url, {
      method,
      headers,
      body: data,
      signal,
    });
    const reader = response.body?.getReader();
    return {
      status: response.status,
      statusText: response.statusText,
      finalUrl: response.url,
      responseHeaders: [...response.headers]
        .map(([name, value]) => `${name}: ${value}\r\n`)
        .join(''),
      read: async () => (await reader?.read())?.value,
      close: () => {},
    };
  };

  // Node의 중계(createRelay)로 보낸다. 다른 출처에 CORS 제한 없이 요청할 때 쓴다.
  const sendByRelay = async (url, { method, headers, data }, signal) => {
    const sendHeaders = new Headers(headers);
    let body = null;
    if (data !== undefined && data !== null) {
      // 문자열, Blob, FormData 등의 바이트와 Content-Type을 브라우저 규칙대로 얻는다.
      const encoded = new Response(data);
      const type = encoded.headers.get('content-type');
      if (type && !sendHeaders.has('content-type')) {
        sendHeaders.set('content-type', type);
      }
      body = toBase64(new Uint8Array(await encoded.arrayBuffer()));
    }
    signal.throwIfAborted();

    // 새로고침해도 이전 요청의 id와 겹치지 않아야 한다.
    const id = crypto.randomUUID();
    const relay = (message) => window[relayName]({ ...message, id });
    let finished = false;
    const close = () => {
      if (finished) return;
      finished = true;
      signal.removeEventListener('abort', close);
      relay({ op: 'abort' }).catch(() => {});
    };
    // 중계의 답을 기다리는 중에도 시간 초과와 중단이 바로 동작하게 한다.
    const call = async (message) => {
      signal.throwIfAborted();
      let handleAbort;
      const aborted = new Promise((_, reject) => {
        handleAbort = () => reject(signal.reason);
        signal.addEventListener('abort', handleAbort, { once: true });
      });
      const result = await Promise.race([relay(message), aborted]).finally(() =>
        signal.removeEventListener('abort', handleAbort),
      );
      if (result.error !== undefined || result.done) {
        finished = true;
        signal.removeEventListener('abort', close);
      }
      if (result.error !== undefined) throw new TypeError(result.error);
      return result;
    };

    signal.addEventListener('abort', close, { once: true });
    const response = await call({
      op: 'open',
      url,
      method,
      headers: Object.fromEntries(sendHeaders),
      body,
    });
    return {
      ...response,
      read: async () => {
        const { chunk } = await call({ op: 'read' });
        return chunk === undefined ? undefined : fromBase64(chunk);
      },
      close,
    };
  };

  const GM_xmlhttpRequest = (details) => {
    const {
      url,
      method = 'GET',
      headers,
      data,
      timeout,
      responseType,
    } = details;
    const controller = new AbortController();
    (async () => {
      const signal = timeout
        ? AbortSignal.any([controller.signal, AbortSignal.timeout(timeout)])
        : controller.signal;
      const target = new URL(url, window.location.href);
      // 같은 출처는 쿠키와 Cloudflare 통과 상태가 필요해 페이지가 직접 보낸다.
      // 페이지의 요청은 도구의 쓰기 차단을 받고, 중계는 같은 규칙을 직접 확인한다.
      const direct =
        target.origin === window.location.origin ||
        !['http:', 'https:'].includes(target.protocol);
      const response = await (direct ? sendByFetch : sendByRelay)(
        target.href,
        { method, headers, data },
        signal,
      );
      const { status, statusText, finalUrl, responseHeaders } = response;

      const header = (name) =>
        responseHeaders
          .split('\r\n')
          .find((line) => line.startsWith(`${name}: `))
          ?.slice(name.length + 2);
      // 압축한 응답의 content-length는 압축된 크기라 진행률에 쓸 수 없다.
      const encoding = header('content-encoding') ?? 'identity';
      const total =
        encoding === 'identity' ? Number(header('content-length')) || 0 : 0;

      const chunks = [];
      let loaded = 0;
      try {
        for (;;) {
          const chunk = await response.read();
          if (controller.signal.aborted) return;
          if (chunk === undefined) break;
          chunks.push(chunk);
          loaded += chunk.byteLength;
          details.onprogress?.({
            loaded,
            total,
            lengthComputable: total > 0,
            status,
            responseHeaders,
          });
        }
      } finally {
        response.close();
      }
      const blob = new Blob(chunks, { type: header('content-type') ?? '' });

      const text = await blob.text();
      let body = text;
      if (responseType === 'blob') body = blob;
      if (responseType === 'arraybuffer') body = await blob.arrayBuffer();
      if (responseType === 'json') body = JSON.parse(text);
      if (controller.signal.aborted) return;
      details.onload?.({
        status,
        statusText,
        finalUrl,
        responseHeaders,
        response: body,
        responseText: text,
      });
    })().catch((error) => {
      // 중단한 요청은 onabort로만 알린다.
      if (controller.signal.aborted) return;
      if (error.name === 'TimeoutError') details.ontimeout?.(error);
      else details.onerror?.(error);
    });

    return {
      abort: () => {
        if (controller.signal.aborted) return;
        controller.abort();
        details.onabort?.();
      },
    };
  };

  // vite-plugin-monkey의 dev 코드는 window에서 GM API를 찾는다.
  Object.assign(window, {
    unsafeWindow: window,
    GM_info,
    GM_getValue,
    GM_setValue,
    GM_deleteValue,
    GM_listValues,
    GM_openInTab,
    GM_xmlhttpRequest,
  });

  // run-at document-body 흉내
  if (document.body) userscript();
  else {
    new MutationObserver((_, observer) => {
      if (!document.body) return;
      observer.disconnect();
      userscript();
    }).observe(document, { childList: true, subtree: true });
  }
}

export function createInjectionSource(code, version) {
  return `(${bootstrap})(${JSON.stringify(STORAGE_PREFIX)}, ${JSON.stringify(RELAY_NAME)}, ${JSON.stringify(version)}, () => {\n${code}\n});`;
}

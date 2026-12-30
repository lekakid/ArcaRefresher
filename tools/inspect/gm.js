/**
 * dev 서버의 유저스크립트를 GM API 대용품과 함께 페이지에 주입할 소스로 만든다.
 *
 * 실제 Tampermonkey와 다른 점:
 * - 격리 환경이 없다. 유저스크립트와 페이지가 같은 window를 쓴다.
 * - 저장은 페이지의 localStorage에 접두사를 붙여 한다.
 * - GM_xmlhttpRequest는 fetch 기반이라 CORS 제한을 받는다.
 *   responseHeaders에도 CORS가 노출하는 헤더만 담긴다.
 *   진행률(onprogress)과 중단(abort, onabort)은 흉내 낸다.
 * - GM_openInTab으로 연 탭에는 유저스크립트가 주입되지 않는다.
 */
export const STORAGE_PREFIX = '__gm:';

// 함수의 소스를 그대로 페이지에 넣으므로 바깥 변수를 참조하면 안 된다.
function bootstrap(prefix, version, userscript) {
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
  // 페이지의 fetch를 쓰므로 도구의 쓰기 차단을 똑같이 받는다.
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
      const response = await fetch(url, {
        method,
        headers,
        body: data,
        signal: timeout
          ? AbortSignal.any([controller.signal, AbortSignal.timeout(timeout)])
          : controller.signal,
      });
      const responseHeaders = [...response.headers]
        .map(([name, value]) => `${name}: ${value}\r\n`)
        .join('');

      let blob;
      if (details.onprogress && response.body) {
        const total = Number(response.headers.get('content-length')) || 0;
        const reader = response.body.getReader();
        const chunks = [];
        let loaded = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (controller.signal.aborted) return;
          chunks.push(value);
          loaded += value.byteLength;
          details.onprogress({
            loaded,
            total,
            lengthComputable: total > 0,
            status: response.status,
            responseHeaders,
          });
        }
        blob = new Blob(chunks, {
          type: response.headers.get('content-type') ?? '',
        });
      } else {
        blob = await response.blob();
      }

      const text = await blob.text();
      let body = text;
      if (responseType === 'blob') body = blob;
      if (responseType === 'arraybuffer') body = await blob.arrayBuffer();
      if (responseType === 'json') body = JSON.parse(text);
      if (controller.signal.aborted) return;
      details.onload?.({
        status: response.status,
        statusText: response.statusText,
        finalUrl: response.url,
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
  return `(${bootstrap})(${JSON.stringify(STORAGE_PREFIX)}, ${JSON.stringify(version)}, () => {\n${code}\n});`;
}

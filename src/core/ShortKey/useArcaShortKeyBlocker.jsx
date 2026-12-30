import { unsafeWindow } from '$';
import { useCallback } from 'react';

const keyBlockerRef = { current: () => false };

// 사이트의 단축키 등록이 되기 전에 패치
// 타 확장 프로그램 및 유저 스크립트의 경우 해당하지 않음
const proto = unsafeWindow.EventTarget.prototype;
const originalAdd = proto.addEventListener;
const originalRemove = proto.removeEventListener;

const EVENT_KEYS = new Set(['keydown', 'keypress', 'keyup']);
const wrapperMap = new WeakMap();

function wrap(listener) {
  let wrappedListener = wrapperMap.get(listener);
  if (wrappedListener) return wrappedListener;

  wrappedListener = function (e) {
    if (keyBlockerRef.current(e)) return;

    return typeof listener === 'function'
      ? listener.call(this, e)
      : listener.handleEvent(e);
  };

  wrapperMap.set(listener, wrappedListener);
  return wrappedListener;
}

const SITE_SCRIPT = /^https:\/\/([\w-]+\.)?arca\.live\//;
// Cloudflare Rocket Loader. 우리보다 늦게 실행되면 addEventListener를 다시 감싸 호출 위치에 끼어든다
const PROXY_SCRIPT = /^https:\/\/([\w-]+\.)?arca\.live\/cdn-cgi\//;

function getCallerUrl() {
  const frames = (new Error().stack || '')
    .split('\n')
    .map(
      (l) =>
        l.match(/(https?|chrome-extension|moz-extension):\/\/[^\s)]+/)?.[0],
    )
    .filter(Boolean);

  // 앞의 둘은 이 함수와 아래의 addEventListener
  return frames.slice(2).find((url) => !PROXY_SCRIPT.test(url)) ?? '';
}

let skipped = false;

/**
 * 콜백이 실행되는 동안 등록하는 이벤트는 호출 위치를 조회하지 않고 차단 대상에서 뺍니다.
 *
 * 스크립트 시작 중에 호출 위치를 조회하면 수십 ms가 걸리므로 createRoot에 사용합니다.
 * @template T
 * @param {function(): T} callback  동기 함수. 사이트 코드를 실행하지 않아야 합니다.
 * @return {T}                      콜백의 반환값
 */
export function skipKeyBlock(callback) {
  skipped = true;
  try {
    return callback();
  } finally {
    skipped = false;
  }
}

proto.addEventListener = function (type, listener, options) {
  if (
    !skipped &&
    EVENT_KEYS.has(type) &&
    listener &&
    SITE_SCRIPT.test(getCallerUrl())
  ) {
    return originalAdd.call(this, type, wrap(listener), options);
  }
  return originalAdd.call(this, type, listener, options);
};
proto.removeEventListener = function (type, listener, options) {
  const wrappedListener = listener && wrapperMap.get(listener);
  return originalRemove.call(this, type, wrappedListener ?? listener, options);
};

export default function useArcaShortKeyBlocker() {
  const setter = useCallback((value) => {
    keyBlockerRef.current = typeof value === 'function' ? value : () => value;
  }, []);

  return setter;
}

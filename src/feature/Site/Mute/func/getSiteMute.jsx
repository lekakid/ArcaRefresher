import { unsafeWindow } from '$';

const CONFIG_SCRIPT = /^\s*window\.LiveConfig\s*=\s*(\{[\s\S]*\})\s*;?\s*$/;

// 잘못된 항목 하나 때문에 뮤트 전체가 예외로 멈추지 않도록 거른다.
function isPattern(value) {
  if (typeof value !== 'string' || !value) return false;

  try {
    new RegExp(value);
    return true;
  } catch (_) {
    return false;
  }
}

function toPatterns(list) {
  return Array.isArray(list) ? list.filter(isPattern) : [];
}

function toSiteMute(mute) {
  return {
    users: toPatterns(mute?.users),
    keywords: toPatterns(mute?.keywords),
  };
}

// Rocket Loader가 설정 스크립트의 실행을 늦추므로 태그의 내용을 직접 읽는다.
function readConfigScript() {
  for (const script of document.querySelectorAll('head script')) {
    const json = script.textContent.match(CONFIG_SCRIPT)?.[1];
    if (!json) continue;

    try {
      return toSiteMute(JSON.parse(json).mute);
    } catch (error) {
      console.warn('[Mute] 사이트 뮤트 설정을 읽지 못했습니다.', error);
      return toSiteMute();
    }
  }

  return undefined;
}

// Rocket Loader는 태그를 DOM에서 뺐다가 실행할 때 다시 넣는다. 빠지기 전인 시작 시점에 읽어 둔다.
let cache = readConfigScript();

export default function getSiteMute() {
  const mute = unsafeWindow.LiveConfig?.mute;
  if (mute) return toSiteMute(mute);

  cache ??= readConfigScript();
  return cache ?? toSiteMute();
}

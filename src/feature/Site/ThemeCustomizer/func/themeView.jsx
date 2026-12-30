/**
 * 테마를 화면에 보여 줍니다. 색 변수를 덮는 style과 html의 라이트/다크 클래스를
 * 관리합니다. 사이트의 설정(쿠키, localStorage)은 건드리지 않습니다.
 */
import { getTarget } from './draft';
import { getAppliedName } from './channel';

// 1초 안에 사이트가 클래스를 이보다 많이 바꾸면 덮어쓰기를 멈춘다.
const MAX_CONFLICTS = 20;

const root = document.documentElement;
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set();

const styleEl = document.createElement('style');
document.body.append(styleEl);

let args = null;
let forced = null; // 우리가 바꿔 보여 주는 모드. 없으면 null
let original = null; // 바꾸기 전 사이트의 클래스
let signature = '';
let conflicts = [];

const readClasses = () => ({
  light: root.classList.contains('theme-light'),
  dark: root.classList.contains('theme-dark'),
});

function writeClasses({ light, dark }) {
  root.classList.toggle('theme-light', light);
  root.classList.toggle('theme-dark', dark);
}

/** 사이트가 원래 보여 주는 모드. 우리가 바꾼 것은 반영하지 않습니다. */
export function getSiteMode() {
  const { light, dark } = forced ? original : readClasses();
  if (dark) return 'dark';
  if (light) return 'light';
  return prefersDark.matches ? 'dark' : 'light';
}

export const isSiteBlack = () => root.classList.contains('theme-black');

/** useSyncExternalStore에 쓰는 사이트 상태. 'light:false' 형식 */
export const getSiteState = () => `${getSiteMode()}:${isSiteBlack()}`;

export function subscribeSite(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function force(mode) {
  if (!mode) {
    if (forced) writeClasses(original);
    forced = null;
    original = null;
    return;
  }
  if (!forced) original = readClasses();
  forced = mode;
  writeClasses({ light: mode === 'light', dark: mode === 'dark' });
}

function toCss(colors) {
  const declarations = Object.entries(colors)
    .filter(([, value]) => !/[;{}]/.test(value))
    .map(([key, value]) => `--color-${key}: ${value} !important;`);
  return `html.theme-custom { ${declarations.join('\n')} }`;
}

function render() {
  const { storage, draft } = args;

  let theme;
  let mode;
  if (draft) {
    theme = getTarget(draft);
    mode = draft.mode;
    force(mode);
  } else {
    if (storage.enabled) theme = storage.theme[getAppliedName(storage)];
    force(theme?.single ? 'light' : null);
    mode = theme?.single ? 'light' : getSiteMode();
  }

  const css = theme ? toCss(theme[mode]) : '';
  if (styleEl.textContent !== css) styleEl.textContent = css;
  root.classList.toggle('theme-custom', !!theme);

  signature = getSiteState();
  listeners.forEach((listener) => listener());
}

export function showTheme(storage, draft) {
  args = { storage, draft };
  render();
}

function handleSiteChange() {
  if (!args) return;

  // 덮어쓴 동안 사이트가 클래스를 바꾸면 되돌릴 값을 갱신하고 다시 덮는다.
  let overridden = false;
  if (forced) {
    const now = readClasses();
    ['light', 'dark'].forEach((key) => {
      if (now[key] === (forced === key)) return;
      original[key] = now[key];
      overridden = true;
    });
  }
  if (overridden) {
    const time = Date.now();
    conflicts = [...conflicts.filter((t) => time - t < 1000), time];
    if (conflicts.length > MAX_CONFLICTS) return;
  }

  if (overridden || getSiteState() !== signature) render();
}

/** 사이트와 브라우저의 라이트/다크 변화를 따릅니다. 해제 함수를 반환합니다. */
export function watchSite() {
  const observer = new MutationObserver(handleSiteChange);
  observer.observe(root, { attributes: true, attributeFilter: ['class'] });
  prefersDark.addEventListener('change', handleSiteChange);
  handleSiteChange();

  return () => {
    observer.disconnect();
    prefersDark.removeEventListener('change', handleSiteChange);
    force(null);
    styleEl.textContent = '';
    root.classList.remove('theme-custom');
  };
}

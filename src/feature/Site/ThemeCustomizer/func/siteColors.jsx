/**
 * 사이트 스타일시트에서 색 변수를 읽습니다.
 * 연결된(href가 있는) 스타일시트만 읽으므로 유저스크립트가 넣은 style은 제외됩니다.
 */
import { hexToHsva, hsvaToHex, rgbToHsva } from 'func/color';

const PREFIX = '--color-';
const USE = /var\(\s*--color-([\w-]+)/g;
const VAR = /var\(\s*--color-([\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\))?))?\)/;
const RGB =
  /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+))?\s*\)$/;
// 사이트가 쓰기만 하고 정의하지 않은 색과 그때 보이는 값.
// 사이트는 이름을 'bg-link-cark-focus'로 잘못 적어 정의했다.
const UNDEFINED_COLORS = { 'bg-link-card-focus': '#00000000' };
const STATES = { hover: '마우스를 올렸을 때', visited: '조회한 뒤' };

let cache = null;
let context = null;

function parseColor(value) {
  const hex = value.startsWith('#') ? hexToHsva(value) : null;
  if (hex) return hex;

  const rgb = RGB.exec(value);
  if (!rgb) return null;
  const [r, g, b, a = 1] = rgb.slice(1).map((v) => v && Number(v));
  return rgbToHsva({ r, g, b, a });
}

/**
 * 색상 선택기에서 쓸 수 있는 hex(#rrggbb, #rrggbbaa)로 바꿉니다.
 * 바꿀 수 없으면 null
 */
export function toHex(value) {
  if (!value) return null;

  let hsva = parseColor(value.trim().toLowerCase());
  if (!hsva && CSS.supports('color', value)) {
    // 색 이름 등은 캔버스가 hex나 rgba()로 바꿔 준다.
    context ??= document.createElement('canvas').getContext('2d');
    context.fillStyle = value;
    hsva = parseColor(context.fillStyle);
  }
  return hsva ? hsvaToHex(hsva, { alpha: true }) : null;
}

function resolve(value, colors) {
  let result = value;
  for (let depth = 0; depth < 5 && VAR.test(result); depth += 1) {
    result = result.replace(VAR, (_, key, fallback) =>
      String(colors[key] ?? fallback ?? ''),
    );
  }
  return toHex(result) ?? result;
}

const resolveAll = (colors, base) =>
  Object.fromEntries(
    Object.entries(colors).map(([key, value]) => [
      key,
      resolve(value, { ...base, ...colors }),
    ]),
  );

// 'a:not(:hover, :focus)'처럼 괄호 안의 쉼표는 나누지 않는다.
const splitSelector = (text) =>
  text.split(/,(?![^()]*\))/).map((s) => s.trim());

function readDefinitions(rule, targets) {
  if (!(rule instanceof CSSStyleRule)) return;

  const selectors = splitSelector(rule.selectorText);
  let colors = null;
  if (selectors.includes('html.theme-dark.theme-black')) colors = targets.black;
  else if (selectors.includes('html.theme-dark')) colors = targets.dark;
  else if (selectors.some((s) => s === 'html' || s === 'html.theme-light'))
    colors = targets.light;
  if (!colors) return;

  Array.from(rule.style)
    .filter((property) => property.startsWith(PREFIX))
    .forEach((property) => {
      colors[property.slice(PREFIX.length)] = rule.style
        .getPropertyValue(property)
        .trim();
    });
}

function readStates(rule, keys, states) {
  splitSelector(rule.selectorText).forEach((selector) => {
    Object.entries(STATES).forEach(([state, role]) => {
      const pseudo = new RegExp(`:${state}(?![\\w-])`, 'g');
      // :not(:visited)처럼 반대 조건인 것은 제외한다.
      if (!pseudo.test(selector) || selector.includes(`:not(:${state}`)) return;

      const base = selector.replace(/:(hover|visited)(?![\w-])/g, '').trim();
      if (!base) return;
      keys.forEach((key) => {
        states.set(`${key} ${role} ${base}`, { key, role, selector: base });
      });
    });
  });
}

// @media, @supports, @keyframes 안의 규칙까지 본다.
function walk(rules, uses, states) {
  Array.from(rules).forEach((rule) => {
    if (rule.style) {
      const keys = [...rule.style.cssText.matchAll(USE)].map(([, key]) => key);
      keys.forEach((key) => uses.set(key, (uses.get(key) ?? 0) + 1));
      if (rule.selectorText && keys.length) readStates(rule, keys, states);
    }
    if (rule.cssRules) walk(rule.cssRules, uses, states);
  });
}

/**
 * @typedef {Object} SiteColors
 * @property {string[]} names   사이트에 있는 색 변수 이름('--color-' 제외)
 * @property {Object<string, string>} light  기본값
 * @property {Object<string, string>} dark
 * @property {Object<string, string>} black  theme-black일 때의 다크 기본값
 * @property {Map<string, number>} uses      변수별 사용 횟수
 * @property {{key: string, role: string, selector: string}[]} states
 */

/**
 * 색 정보를 읽습니다. 읽은 것이 없으면 names가 비며 다음에 다시 읽습니다.
 * @return {SiteColors}
 */
export function readSiteColors() {
  if (cache) return cache;

  const definitions = { light: {}, dark: {}, black: {} };
  const uses = new Map();
  const states = new Map();
  Array.from(document.styleSheets)
    .filter((sheet) => sheet.href)
    .forEach((sheet) => {
      try {
        const rules = sheet.cssRules;
        Array.from(rules).forEach((rule) => readDefinitions(rule, definitions));
        walk(rules, uses, states);
      } catch (error) {
        // 다른 출처의 스타일시트는 읽을 수 없다.
        if (error.name !== 'SecurityError') {
          console.warn('[ThemeCustomizer] 스타일시트를 읽지 못함', error);
        }
      }
    });

  // 하나도 읽지 못했으면 비워 두어 다시 읽게 한다.
  if (Object.keys(definitions.light).length) {
    Object.entries(UNDEFINED_COLORS).forEach(([key, value]) => {
      if (uses.has(key)) definitions.light[key] ??= value;
    });
  }

  const light = resolveAll(definitions.light);
  const dark = resolveAll(definitions.dark, definitions.light);
  const black = resolveAll(definitions.black, {
    ...definitions.light,
    ...definitions.dark,
  });
  const names = Object.keys({ ...definitions.light, ...definitions.dark });
  const result = {
    names,
    light: { ...dark, ...light },
    dark: { ...light, ...dark },
    black: { ...light, ...dark, ...black },
    uses,
    states: [...states.values()],
  };
  if (names.length) cache = result;
  return result;
}

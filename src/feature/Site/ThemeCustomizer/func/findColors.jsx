/**
 * 화면의 요소가 어떤 색 변수를 쓰는지 알아냅니다.
 */
const TRANSPARENT = 'rgba(0, 0, 0, 0)';
const SIDES = ['Top', 'Right', 'Bottom', 'Left'];

// 우리 스크립트가 그린 요소인지 확인한다. 사이트는 React를 쓰지 않는다.
function isOurs(element) {
  for (let node = element; node; node = node.parentElement) {
    const ours = Object.keys(node).some(
      (key) =>
        key.startsWith('__reactFiber$') || key.startsWith('__reactContainer$'),
    );
    if (ours) return true;
  }
  return false;
}

/** 좌표에 있는 사이트 요소 중 가장 위의 것 */
export function elementAt(x, y) {
  return document.elementsFromPoint(x, y).find((element) => !isOurs(element));
}

function hasText(element) {
  if (element.matches('input, textarea, select')) return true;
  return [...element.childNodes].some(
    (node) => node.nodeType === Node.TEXT_NODE && node.data.trim(),
  );
}

// 요소에 보이는 색을 역할과 함께 모은다.
function readStyles(element) {
  const found = [];
  const add = (role, color) => found.push({ role, color });

  const style = getComputedStyle(element);
  if (style.backgroundColor !== TRANSPARENT) {
    add('배경', style.backgroundColor);
  }
  if (hasText(element)) add('글자', style.color);
  SIDES.forEach((side) => {
    if (
      parseFloat(style[`border${side}Width`]) > 0 &&
      style[`border${side}Style`] !== 'none' &&
      style[`border${side}Color`] !== TRANSPARENT
    ) {
      add('테두리', style[`border${side}Color`]);
    }
  });
  if (style.backgroundColor === TRANSPARENT) {
    for (let node = element.parentElement; node; node = node.parentElement) {
      const { backgroundColor } = getComputedStyle(node);
      if (backgroundColor !== TRANSPARENT) {
        add('뒤 배경', backgroundColor);
        break;
      }
    }
  }
  return found;
}

/**
 * 요소에 보이는 색의 역할만 읽습니다. 변수를 찾는 findColors는 페이지 전체의 스타일을
 * 다시 계산하게 하므로, 마우스를 따라다니는 표시에는 이 함수를 씁니다.
 * @return {string[]} 배경, 글자, 테두리, 뒤 배경
 */
export function findRoles(element) {
  return [...new Set(readStyles(element).map(({ role }) => role))];
}

function readColors(element, keyOf) {
  const found = [];
  readStyles(element).forEach(({ role, color }) => {
    const key = keyOf.get(color);
    const same = found.find((item) =>
      key ? item.key === key : !item.key && item.color === color,
    );
    if (!same) found.push({ key, color, roles: [role] });
    else if (!same.roles.includes(role)) same.roles.push(role);
  });
  return found.map(({ roles, ...item }) => ({
    ...item,
    role: roles.join(' · '),
  }));
}

function matches(element, selector) {
  try {
    return !!element.closest(selector);
  } catch {
    // 상태 조건을 떼어 내면서 쓸 수 없게 된 선택자
    return false;
  }
}

/**
 * @param {Element} element
 * @param {import('./siteColors').SiteColors} siteColors
 * @return {{now: {key?: string, role: string, color: string}[],
 *  near: {key: string, role: string}[]}} 현재 색상과 상태별 색상
 */
export default function findColors(element, { names, states }) {
  // 변수마다 다른 색을 잠깐 넣고 계산된 색으로 변수를 되찾는다.
  const keyOf = new Map();
  const declarations = names.map((key, index) => {
    const green = 2 + Math.floor(index / 256);
    keyOf.set(`rgb(1, ${green}, ${index % 256})`, key);
    return `--color-${key}: rgb(1, ${green}, ${index % 256}) !important;`;
  });
  const probe = document.createElement('style');
  probe.textContent = `
    *, *::before, *::after { transition: none !important; animation: none !important; }
    html:root:root:root { ${declarations.join('')} }
  `;

  let now;
  try {
    document.head.append(probe);
    now = readColors(element, keyOf);
  } finally {
    probe.remove();
  }

  const near = new Map();
  states
    .filter(({ selector }) => matches(element, selector))
    .forEach(({ key, role }) => near.set(`${key} ${role}`, { key, role }));

  return { now, near: [...near.values()] };
}

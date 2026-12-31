// 보고에 넣는 브라우저와 유저스크립트 관리자 이름

const MANAGERS = [
  'Tampermonkey',
  'Violentmonkey',
  'Greasemonkey',
  'ScriptCat',
  'AdGuard',
];

// Chrome 기반 브라우저는 Chrome보다 먼저 확인한다
const CHROMIUM_FORKS = [
  { name: 'Whale', brand: 'Whale', agent: /\bWhale\/(\d+)/ },
  {
    name: 'Edge',
    brand: 'Microsoft Edge',
    agent: /\bEdg(?:e|A|iOS)?\/(\d+)/,
  },
  { name: 'Opera', brand: 'Opera', agent: /\b(?:OPR|OPT)\/(\d+)/ },
  {
    name: 'Samsung Internet',
    brand: 'Samsung Internet',
    agent: /\bSamsungBrowser\/(\d+)/,
  },
];

const OTHERS = [
  { name: 'Chrome', agent: /\b(?:Chrome|CriOS)\/(\d+)/ },
  { name: 'Firefox', agent: /\b(?:Firefox|FxiOS)\/(\d+)/ },
  { name: 'Safari', agent: /\bVersion\/(\d+)[\d.]* (?:Mobile\/\S+ )?Safari\// },
];

const format = (name, version) => `${name} ${parseInt(version, 10)}`;

/**
 * @return {string} `이름 주버전`. 알 수 없으면 'Other'
 */
export function getBrowser({ userAgentData, userAgent }) {
  const brands = userAgentData?.brands ?? [];
  const findBrand = (name) => brands.find(({ brand }) => brand === name);

  for (const { name, brand } of CHROMIUM_FORKS) {
    const found = findBrand(brand);
    if (found) return format(name, found.version);
  }
  // 자기 이름을 brands에 넣지 않는 브라우저가 있어 userAgent도 확인한다
  for (const { name, agent } of CHROMIUM_FORKS) {
    const match = userAgent.match(agent);
    if (match) return format(name, match[1]);
  }

  const chrome = findBrand('Google Chrome');
  if (chrome) return format('Chrome', chrome.version);

  for (const { name, agent } of OTHERS) {
    const match = userAgent.match(agent);
    if (match) return format(name, match[1]);
  }
  return 'Other';
}

export function getManager(scriptHandler) {
  const lower = String(scriptHandler).toLowerCase();
  return MANAGERS.find((name) => name.toLowerCase() === lower) ?? 'Other';
}

// 자동 동기화의 선택. node에서 검사하므로 '$'나 store를 import하지 않는다.

/**
 * 묻지 않고 정할 수 있는 항목은 정하고, 나머지는 보류합니다.
 * @param {Object[]} items planModules의 항목
 * @return {{choices: Object, held: {id: string, reason: ('conflict'|'bulk'|'noBase')}[]}}
 */
export function decideItems(items) {
  const choices = {};
  const held = [];
  items.forEach(({ id, options, recommended, hasBase, bulk }) => {
    let reason = null;
    if (!hasBase) reason = 'noBase';
    else if (options.merge) reason = bulk ? 'bulk' : null;
    else if (!recommended) reason = 'conflict';

    if (reason) held.push({ id, reason });
    else choices[id] = options.merge ? 'merge' : recommended;
  });
  return { choices, held };
}

// 객체의 키 순서에 흔들리지 않는 문자열
function stringify(value) {
  if (Array.isArray(value)) return `[${value.map(stringify).join(',')}]`;
  if (value === null || typeof value !== 'object') return JSON.stringify(value);

  const entries = Object.keys(value)
    .filter((key) => value[key] !== undefined)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${stringify(value[key])}`);
  return `{${entries.join(',')}}`;
}

/**
 * 보류한 항목이 지난번과 같은지 비교할 짧은 해시(FNV-1a). 값은 남지 않습니다.
 * @param {{id: string}[]} held
 * @param {Object[]} entries planModules의 entries
 */
export function getHeldKey(held, entries) {
  const ids = new Set(held.map(({ id }) => id));
  const text = stringify(
    entries
      .filter(({ id }) => ids.has(id))
      .map(({ id, results }) => [id, results.local, results.remote])
      .sort(([a], [b]) => a.localeCompare(b)),
  );

  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

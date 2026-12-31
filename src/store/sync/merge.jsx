// 설정 병합. node에서 단독 실행해 검사하므로 '$'나 store를 import하지 않는다.
import { getSourceKeys, migrateStorage } from './migrate.jsx';
import { REMOVED_MODULES } from './removed.jsx';
import { atomic } from './rules.jsx';

const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const kindOf = (value) => {
  if (Array.isArray(value)) return 'array';
  return isObject(value) ? 'object' : 'primitive';
};

// `__proto__` 같은 키가 와도 자기 속성만 읽는다.
const own = (object, key) =>
  isObject(object) && Object.hasOwn(object, key) ? object[key] : undefined;

const definedKeys = (object) =>
  Object.keys(object).filter((key) => object[key] !== undefined);

/**
 * 객체의 키 순서를 무시하고 깊게 비교합니다. 값이 undefined인 키는 없는 것으로 봅니다.
 */
export function isEqual(a, b) {
  if (Object.is(a, b)) return true;

  const kind = kindOf(a);
  if (kind === 'primitive' || kind !== kindOf(b)) return false;

  if (kind === 'array') {
    return a.length === b.length && a.every((v, i) => isEqual(v, b[i]));
  }

  const keys = definedKeys(a);
  return (
    keys.length === definedKeys(b).length &&
    keys.every((key) => Object.hasOwn(b, key) && isEqual(a[key], b[key]))
  );
}

// 양쪽에 있는 항목의 상대 순서가 base와 다른지 확인한다.
function isReordered(baseKeys, keys) {
  const inBase = new Set(baseKeys);
  const inKeys = new Set(keys);
  const before = baseKeys.filter((key) => inKeys.has(key));
  const after = keys.filter((key) => inBase.has(key));
  return before.some((key, i) => key !== after[i]);
}

/**
 * 순서를 정합니다. 우선하는 쪽이 순서를 바꿨으면 그 순서를, 아니면 다른 쪽 순서를
 * 앞세웁니다. base가 없으면 우선하는 쪽 순서를 앞세웁니다.
 */
function orderKeys(baseKeys, localKeys, remoteKeys, prefer) {
  const [main, other] =
    prefer === 'local' ? [localKeys, remoteKeys] : [remoteKeys, localKeys];
  const useMain = !baseKeys || isReordered(baseKeys, main);
  return [...new Set(useMain ? [...main, ...other] : [...other, ...main])];
}

const uniquePrimitives = (array) => [
  ...new Set(array.filter((value) => kindOf(value) === 'primitive')),
];

function mergeSet({ base, local, remote, prefer, keepDeleted }) {
  const baseKeys = base && uniquePrimitives(base);
  const localKeys = uniquePrimitives(local);
  const remoteKeys = uniquePrimitives(remote);

  const inBase = new Set(baseKeys);
  const inLocal = new Set(localKeys);
  const inRemote = new Set(remoteKeys);

  // 한쪽에만 있는 값은 새로 추가한 것이면 남기고, base에 있었으면 지운 것으로 본다.
  const value = orderKeys(baseKeys, localKeys, remoteKeys, prefer).filter(
    (key) =>
      (inLocal.has(key) && inRemote.has(key)) ||
      keepDeleted ||
      !inBase.has(key),
  );

  return { value, conflict: false };
}

// keyField가 없는 항목은 버리고, 키가 겹치면 앞의 것을 쓴다.
function indexItems(array, keyField) {
  const items = new Map();
  array.forEach((item) => {
    const key = own(item, keyField);
    if (key !== undefined && !items.has(key)) items.set(key, item);
  });
  return items;
}

function mergeList({ base, local, remote, rule, prefer, keepDeleted }) {
  const baseItems = base && indexItems(base, rule.keyField);
  const localItems = indexItems(local, rule.keyField);
  const remoteItems = indexItems(remote, rule.keyField);

  let conflict = false;
  const value = orderKeys(
    baseItems && [...baseItems.keys()],
    [...localItems.keys()],
    [...remoteItems.keys()],
    prefer,
  ).flatMap((key) => {
    const result = mergeValue({
      base: baseItems?.get(key),
      local: localItems.get(key),
      remote: remoteItems.get(key),
      rule: rule.childRule,
      prefer,
      keepDeleted,
    });
    conflict ||= result.conflict;
    return result.value === undefined ? [] : [result.value];
  });

  return { value, conflict };
}

function mergeObject({ base, local, remote, rule, prefer, keepDeleted }) {
  const ruleOf = (key) =>
    rule.type === 'map' ? rule.childRule : (own(rule.fields, key) ?? atomic);

  let conflict = false;
  const entries = [
    ...new Set([...Object.keys(local), ...Object.keys(remote)]),
  ].flatMap((key) => {
    const result = mergeValue({
      base: own(base, key),
      local: own(local, key),
      remote: own(remote, key),
      rule: ruleOf(key),
      prefer,
      keepDeleted,
    });
    conflict ||= result.conflict;
    return result.value === undefined ? [] : [[key, result.value]];
  });

  return { value: Object.fromEntries(entries), conflict };
}

const containers = {
  set: { kind: 'array', merge: mergeSet },
  list: { kind: 'array', merge: mergeList },
  map: { kind: 'object', merge: mergeObject },
  record: { kind: 'object', merge: mergeObject },
};

/**
 * 값 하나를 3-way 병합합니다. 없는 값은 undefined입니다.
 * conflict는 base 없이 서로 다른 값 중 하나를 골랐을 때 true입니다.
 * 입력은 바꾸지 않지만 결과가 입력의 일부를 그대로 참조할 수 있습니다.
 */
export function mergeValue({
  base,
  local,
  remote,
  rule = atomic,
  prefer = 'local',
  keepDeleted = false,
}) {
  const done = (value, conflict = false) => ({ value, conflict });

  if (isEqual(local, remote)) return done(local);

  // 한쪽에 없는 값: 추가했거나 다른 쪽에서 고쳤으면 남기고, 그대로면 삭제를 따른다.
  if (local === undefined || remote === undefined) {
    const rest = local === undefined ? remote : local;
    if (keepDeleted || base === undefined) return done(rest);
    return done(isEqual(rest, base) ? undefined : rest);
  }

  const container = containers[rule.type];
  if (container) {
    const localValid = kindOf(local) === container.kind;
    const remoteValid = kindOf(remote) === container.kind;
    if (localValid && remoteValid) {
      return container.merge({
        base: kindOf(base) === container.kind ? base : undefined,
        local,
        remote,
        rule,
        prefer,
        keepDeleted,
      });
    }
    // 한쪽만 형식이 맞으면 그 값을 쓴다.
    if (localValid) return done(local);
    if (remoteValid) return done(remote);
  }

  const preferred = prefer === 'local' ? local : remote;
  if (base === undefined) return done(preferred, true);
  if (isEqual(local, base)) return done(remote);
  if (isEqual(remote, base)) return done(local);
  return done(preferred);
}

/**
 * 동기화 대상인 최상위 키 목록
 */
export function getTargetKeys({ defaultStorage, sync }) {
  const exclude = sync?.exclude ?? [];
  return Object.keys(defaultStorage).filter(
    (key) => key !== 'version' && !exclude.includes(key),
  );
}

const getVersion = ({ defaultStorage }) => defaultStorage.version || 0;

const isEntry = (entry) =>
  isObject(entry) &&
  isObject(entry.storage) &&
  Number.isInteger(entry.version ?? 0);

// data에 담긴 다른 모듈의 값을 변환의 출처로 읽는다.
const readSourceFrom = (data) => (key) => {
  const entry = own(data, key);
  if (!isEntry(entry)) return undefined;
  return { ...entry.storage, version: entry.version || 0 };
};

/**
 * 저장값을 현재 버전으로 바꾸고 대상 키만 남깁니다. data는 entry가 속한 쪽의 전체입니다.
 * @return {Object|null} 읽을 수 없으면 null
 */
function readStorage(module, entry, data) {
  if (!isEntry(entry)) return null;

  const { defaultStorage } = module;
  const version = entry.version || 0;
  const targetVersion = getVersion(module);
  if (version > targetVersion) return null;

  let { storage } = entry;
  if (version < targetVersion) {
    const result = migrateStorage(
      module,
      { ...storage, version },
      readSourceFrom(data),
    );
    if (result.status === 'unreadable') return null;
    ({ storage } = result);
  }

  return Object.fromEntries(
    getTargetKeys(module)
      .filter((key) => {
        const value = own(storage, key);
        return (
          value !== undefined && kindOf(value) === kindOf(defaultStorage[key])
        );
      })
      .map((key) => [key, storage[key]]),
  );
}

const emptyDiff = () => ({
  added: 0,
  removed: 0,
  changed: 0,
  settings: 0,
  reordered: false,
});

function countKeys(diff, before, after) {
  const inBefore = new Set(before);
  const inAfter = new Set(after);
  const added = after.filter((key) => !inBefore.has(key)).length;
  const removed = before.filter((key) => !inAfter.has(key)).length;
  diff.added += added;
  diff.removed += removed;
  return !added && !removed;
}

// 항목 하나의 차이. 안쪽에 규칙이 있으면 내려가 센다.
function countItem(diff, before, after, rule) {
  if (isEqual(before, after)) return;
  if (!countContainer(diff, before, after, rule)) diff.changed += 1;
}

/**
 * @return {boolean} 규칙에 맞는 컨테이너가 아니면 false
 */
function countContainer(diff, before, after, rule) {
  const kind = containers[rule.type]?.kind;
  if (!kind || kindOf(before) !== kind || kindOf(after) !== kind) return false;

  if (rule.type === 'set' || rule.type === 'list') {
    const items = [before, after].map((array) =>
      rule.type === 'set'
        ? new Map(uniquePrimitives(array).map((value) => [value, value]))
        : indexItems(array, rule.keyField),
    );
    const [beforeKeys, afterKeys] = items.map((map) => [...map.keys()]);
    if (countKeys(diff, beforeKeys, afterKeys)) {
      diff.reordered ||= isReordered(beforeKeys, afterKeys);
    }
    beforeKeys
      .filter((key) => items[1].has(key))
      .forEach((key) =>
        countItem(
          diff,
          items[0].get(key),
          items[1].get(key),
          rule.childRule ?? atomic,
        ),
      );
    return true;
  }

  const beforeKeys = definedKeys(before);
  const afterKeys = definedKeys(after);
  if (rule.type === 'map') {
    countKeys(diff, beforeKeys, afterKeys);
    beforeKeys
      .filter((key) => afterKeys.includes(key))
      .forEach((key) =>
        countItem(diff, before[key], after[key], rule.childRule),
      );
    return true;
  }

  let changed = false;
  new Set([...beforeKeys, ...afterKeys]).forEach((key) => {
    const prev = own(before, key);
    const next = own(after, key);
    if (isEqual(prev, next)) return;
    const fieldRule = own(rule.fields, key) ?? atomic;
    changed = !countContainer(diff, prev, next, fieldRule) || changed;
  });
  if (changed) diff.changed += 1;
  return true;
}

// 이 수 이상이던 목록이 절반 넘게 줄면 대량 삭제로 본다.
const BULK_SIZE = 20;

/** 규칙상 목록(중첩 포함)의 항목이 대량으로 사라지는지 확인합니다. */
function losesMany(before, after, rule) {
  if (rule.type === 'record') {
    return Object.entries(rule.fields).some(([key, fieldRule]) =>
      losesMany(own(before, key), own(after, key), fieldRule),
    );
  }

  const kind = containers[rule.type]?.kind;
  if (!kind || kindOf(before) !== kind) return false;

  const toItems = (value) => {
    if (kindOf(value) !== kind) return new Map();
    if (rule.type === 'list') return indexItems(value, rule.keyField);
    if (rule.type === 'set') {
      return new Map(uniquePrimitives(value).map((item) => [item, item]));
    }
    return new Map(definedKeys(value).map((key) => [key, value[key]]));
  };
  const previous = toItems(before);
  const next = toItems(after);
  const removed = [...previous.keys()].filter((key) => !next.has(key)).length;
  if (previous.size >= BULK_SIZE && removed * 2 > previous.size) return true;

  return (
    rule.type !== 'set' &&
    [...previous].some(([key, item]) =>
      losesMany(item, next.get(key), rule.childRule),
    )
  );
}

const losesManyIn = (before, after, rules) =>
  Object.entries(rules).some(([key, rule]) =>
    losesMany(own(before, key), own(after, key), rule),
  );

// before를 after로 바꿀 때 달라지는 것
function diffStorage(before, after, rules) {
  const diff = emptyDiff();
  new Set([...Object.keys(before), ...Object.keys(after)]).forEach((key) => {
    const prev = own(before, key);
    const next = own(after, key);
    if (isEqual(prev, next)) return;
    const rule = own(rules, key) ?? atomic;
    if (!countContainer(diff, prev, next, rule)) diff.settings += 1;
  });
  return diff;
}

const getTime = (entry) =>
  Number.isFinite(entry?.modifiedAt) ? entry.modifiedAt : undefined;

const laterTime = (a, b) => {
  if (a === undefined) return b;
  return b === undefined ? a : Math.max(a, b);
};

const makeEntry = (version, storage, modifiedAt) =>
  modifiedAt === undefined
    ? { version, storage }
    : { version, storage, modifiedAt };

/**
 * 양쪽을 현재 버전으로 바꾸고, 빈 키를 서로 채운 뒤 정규화합니다.
 * @return {{local: Object, remote: Object}|null} 병합할 수 없으면 null
 */
function prepare(module, local, remote) {
  const localStorage = readStorage(module, local.entry, local.data);
  const remoteStorage = readStorage(module, remote.entry, remote.data);
  if (!localStorage || !remoteStorage) return null;

  // 한쪽만 정규화하면 기기끼리 같은 차이를 계속 주고받는다.
  const finish = (storage) => {
    const cloned = structuredClone(storage);
    return module.sync.normalize ? module.sync.normalize(cloned) : cloned;
  };
  return {
    local: finish({ ...remoteStorage, ...localStorage }),
    remote: finish({ ...localStorage, ...remoteStorage }),
  };
}

function combine(module, { base, local, remote }, prefer, keepDeleted) {
  const entries = getTargetKeys(module).flatMap((key) => {
    const { value } = mergeValue({
      base: own(base, key),
      local: own(local, key),
      remote: own(remote, key),
      rule: own(module.sync.rules, key),
      prefer,
      keepDeleted,
    });
    return value === undefined ? [] : [[key, value]];
  });

  const storage = structuredClone(Object.fromEntries(entries));
  return module.sync.normalize ? module.sync.normalize(storage) : storage;
}

// 규칙이 없는 모듈은 한쪽만 바뀌었을 때만 추천한다.
function recommend(module, base, local, remote) {
  if (!base) return null;

  const isChanged = (side) =>
    getTargetKeys(module).some((key) =>
      Object.hasOwn(base, key)
        ? !isEqual(own(side, key), base[key])
        : !isEqual(own(local, key), own(remote, key)),
    );
  const localChanged = isChanged(local);
  if (localChanged === isChanged(remote)) return null;
  return localChanged ? 'local' : 'remote';
}

const findSyncModules = (modules) =>
  new Map(modules.filter(({ sync }) => sync).map((m) => [m.id, m]));

const unionIds = (...targets) => [
  ...new Set(targets.flatMap((target) => Object.keys(target ?? {}))),
];

// 모듈의 값 없이 출처만 있는 쪽에는 출처를 변환한 항목을 만들어 넣는다.
function addFromSources(modules, data) {
  let result = data;
  modules.forEach((module) => {
    if (!isObject(data) || Object.hasOwn(data, module.id)) return;

    const found = getSourceKeys(module)
      .map((key) => own(data, key))
      .filter(isEntry);
    if (found.length === 0) return;

    const { status, storage } = migrateStorage(
      module,
      undefined,
      readSourceFrom(data),
    );
    if (status !== 'migrated') return;

    const rest = { ...storage };
    delete rest.version;
    const time = found.map(getTime).reduce(laterTime, undefined);
    result = {
      ...result,
      [module.id]: makeEntry(getVersion(module), rest, time),
    };
  });
  return result;
}

/**
 * 로컬과 원격 설정을 비교해 골라야 하는 항목을 만듭니다.
 * 병합할 수 없는 모듈은 원격 값을 그대로 옮기고 skipped에 넣습니다.
 * 제거된 모듈은 결과와 skipped에 모두 넣지 않습니다.
 * @return {{items: Object[], skipped: string[], entries: Object[]}}
 */
export function planModules({
  modules,
  base: baseInput,
  local,
  remote: remoteInput,
  prefer = 'local',
  keepDeleted = false,
}) {
  const syncModules = findSyncModules(modules);
  // 로컬은 시작할 때 이미 변환했다. 로컬에 없으면 동기화를 껐거나 저장이 막힌 모듈이다.
  const targets = [...syncModules.values()].filter(({ id }) => own(local, id));
  const base = addFromSources(targets, baseInput);
  const remote = addFromSources(targets, remoteInput);
  const items = [];
  const skipped = [];
  const entries = [];

  unionIds(local, remote).forEach((id) => {
    // 제거된 모듈은 버린다. 변환의 출처로만 읽는다.
    if (Object.hasOwn(REMOVED_MODULES, id)) return;

    const localEntry = own(local, id);
    const remoteEntry = own(remote, id);
    if (remoteEntry === undefined) {
      if (localEntry !== undefined) entries.push({ id, entry: localEntry });
      return;
    }

    const module = syncModules.get(id);
    const sides =
      module &&
      prepare(
        module,
        { entry: localEntry, data: local },
        { entry: remoteEntry, data: remote },
      );
    if (!sides) {
      skipped.push(id);
      // 원격 값이 깨졌으면 로컬 값을 지킨다.
      const broken = module && localEntry && !isEntry(remoteEntry);
      entries.push({ id, entry: broken ? localEntry : remoteEntry });
      return;
    }

    const version = getVersion(module);
    const times = { local: getTime(localEntry), remote: getTime(remoteEntry) };
    if (isEqual(sides.local, sides.remote)) {
      const time = laterTime(times.local, times.remote);
      entries.push({ id, entry: makeEntry(version, sides.local, time) });
      return;
    }

    const baseStorage = readStorage(module, own(base, id), base);
    const rules = module.sync.rules ?? {};
    const results = {};
    const hasRules = Object.keys(rules).length > 0;
    if (hasRules) {
      let side = prefer;
      if (prefer === 'newer') {
        // 시각을 모르면 로컬을 우선한다.
        side = times.remote > times.local ? 'remote' : 'local';
      }
      results.merge = combine(
        module,
        { base: baseStorage, ...sides },
        side,
        keepDeleted,
      );
    }
    results.local = sides.local;
    results.remote = sides.remote;

    items.push({
      id,
      options: Object.fromEntries(
        Object.entries(results).map(([choice, result]) => [
          choice,
          {
            local: diffStorage(sides.local, result, rules),
            remote: diffStorage(sides.remote, result, rules),
          },
        ]),
      ),
      recommended: hasRules
        ? 'merge'
        : recommend(module, baseStorage, sides.local, sides.remote),
      hasBase: baseStorage !== null,
      // 합친 결과가 어느 한쪽의 항목을 대량으로 지우는지
      bulk:
        hasRules &&
        [sides.local, sides.remote].some((side) =>
          losesManyIn(side, results.merge, rules),
        ),
      modifiedAt: Object.fromEntries(
        Object.entries(times).filter(([, time]) => time !== undefined),
      ),
    });
    entries.push({ id, version, results, times });
  });

  return { items, skipped, entries };
}

/**
 * 고른 대로 결과를 만듭니다. 고르지 않은 항목이 있으면 예외를 던집니다.
 */
export function resolvePlan(plan, choices, now) {
  return Object.fromEntries(
    plan.entries.map(({ id, entry, version, results, times }) => {
      if (!results) return [id, structuredClone(entry)];

      const storage = own(results, own(choices, id));
      if (!storage) throw new Error(`선택하지 않은 항목이 있음: ${id}`);

      let time = now;
      if (isEqual(storage, results.remote)) time = times.remote;
      else if (isEqual(storage, results.local)) time = times.local;

      return [id, makeEntry(version, structuredClone(storage), time)];
    }),
  );
}

/**
 * 동시에 올라온 두 파일의 설정을 합칩니다. b가 더 최근 파일입니다.
 * 삭제는 적용하지 않고, 값이 겹치면 b를 우선합니다.
 */
export function mergeHeads(modulesInfo, ancestor, a, b) {
  const syncModules = findSyncModules(modulesInfo);

  return Object.fromEntries(
    unionIds(a, b).flatMap((id) => {
      const left = own(a, id);
      const right = own(b, id);
      if (left === undefined || right === undefined) {
        const rest = left ?? right;
        return rest === undefined ? [] : [[id, structuredClone(rest)]];
      }

      const module = syncModules.get(id);
      const sides =
        module &&
        prepare(module, { entry: left, data: a }, { entry: right, data: b });
      if (sides) {
        const base = readStorage(module, own(ancestor, id), ancestor);
        const storage = combine(module, { base, ...sides }, 'remote', true);
        const time = laterTime(getTime(left), getTime(right));
        return [[id, makeEntry(getVersion(module), storage, time)]];
      }

      // 모르거나 새 버전인 모듈은 버전이 높은 쪽을 남긴다.
      const newer = (left?.version || 0) > (right?.version || 0) ? left : right;
      return [[id, structuredClone(newer)]];
    }),
  );
}

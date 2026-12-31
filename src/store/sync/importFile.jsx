// 설정 파일 가져오기. 동기화와 같은 방식으로 비교해 항목별로 고른다.
import { flushPendingWrites, isSaveBlocked } from '../storage';
import { applyModules, getLocalModules } from './index';
import { convertLegacyKeys, withUserColor } from './legacy';
import { SYNC_STATE_KEY, readLocal, writeLocal } from './localData';
import { isEqual, planModules, resolvePlan } from './merge';
import { getModules } from './registry';
import { map } from './rules';

const TEMP_ID = 'TemporarySave';
const TEMP_KEY = 'tempArticleList';

/** 임시 저장한 글의 항목 id. 동기화에서는 빠지지만 가져오기에서는 따로 고른다. */
export const TEMP_ARTICLE_ITEM = `${TEMP_ID}/${TEMP_KEY}`;

export class ImportError extends Error {
  /**
   * @param {'invalid'|'blocked'} code
   */
  constructor(code) {
    super(code);
    this.name = 'ImportError';
    this.code = code;
  }
}

const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

// 모듈이 아닌 id라 이 탭의 저장이 중지됐는지만 알 수 있다.
function checkBlocked() {
  if (isSaveBlocked(TEMP_ARTICLE_ITEM)) throw new ImportError('blocked');
}

/**
 * 파일의 값 하나를 현재 버전으로 바꿉니다. 더 새 버전은 그대로 둡니다.
 * @return {Object|null} 변환하지 못하면 null
 */
function convertEntry({ id, defaultStorage, updater }, value, data) {
  const version = value.version || 0;
  const targetVersion = defaultStorage.version || 0;
  let storage = structuredClone(value);

  if (version < targetVersion) {
    if (!updater) return null;
    const update = () => updater(storage, structuredClone(defaultStorage));
    try {
      storage = id === 'Memo' ? withUserColor(data, update) : update();
    } catch (error) {
      console.warn(`[${id}] 이전 버전의 설정을 변환하지 못함`, error.name);
      return null;
    }
    if (!isObject(storage)) return null;
  }

  delete storage.version;
  return { version: Math.max(version, targetVersion), storage };
}

/**
 * 설정 파일의 내용을 읽습니다.
 * @param {string} text
 * @return {{modules: Object, failed: string[]}}
 */
export function readImportFile(text) {
  checkBlocked();

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new ImportError('invalid');
  }
  if (!isObject(parsed)) throw new ImportError('invalid');

  const registered = getModules();
  const data = convertLegacyKeys(
    parsed,
    Object.fromEntries(registered.map((m) => [m.id, m.defaultStorage])),
  );

  const modules = {};
  const failed = [];
  registered.forEach((module) => {
    const { id, portable } = module;
    if (!portable) return;
    if (!Object.hasOwn(data, id) || !isObject(data[id])) return;

    const entry = convertEntry(module, data[id], data);
    if (entry) modules[id] = entry;
    else failed.push(id);
  });

  if (Object.keys(modules).length === 0 && failed.length === 0) {
    throw new ImportError('invalid');
  }

  const temp = modules[TEMP_ID];
  if (isObject(temp?.storage[TEMP_KEY])) {
    modules[TEMP_ARTICLE_ITEM] = {
      version: temp.version,
      storage: { [TEMP_KEY]: temp.storage[TEMP_KEY] },
    };
  }

  return { modules, failed };
}

function buildPlan(store, file) {
  const state = store.getState();
  const registered = getModules();
  const version = registered.find(({ id }) => id === TEMP_ID)?.defaultStorage
    .version;

  const local = getLocalModules(state, { all: true });
  if (local[TEMP_ID]) {
    local[TEMP_ARTICLE_ITEM] = {
      version: local[TEMP_ID].version,
      storage: {
        [TEMP_KEY]: structuredClone(state[TEMP_ID].storage[TEMP_KEY]),
      },
    };
  }

  const plan = planModules({
    modules: [
      ...registered.map((module) => ({ ...module, sync: module.sync ?? {} })),
      {
        id: TEMP_ARTICLE_ITEM,
        defaultStorage: { version, [TEMP_KEY]: {} },
        sync: { rules: { [TEMP_KEY]: map() } },
      },
    ],
    local,
    remote: file.modules,
    prefer: 'remote',
    keepDeleted: true,
  });

  return {
    ...plan,
    items: plan.items.map((item) => ({ ...item, recommended: 'remote' })),
  };
}

/**
 * 가져오면 달라지는 항목을 알아냅니다.
 * @return {{items: Object[], skipped: string[]}}
 */
export function planImport(store, file) {
  const { items, skipped } = buildPlan(store, file);
  return { items, skipped: [...file.failed, ...skipped] };
}

/**
 * 고른 대로 설정 파일을 반영합니다.
 */
export function applyImport(store, file, choices) {
  checkBlocked();

  const plan = buildPlan(store, file);
  // 그사이 새로 달라진 항목은 파일 값을 쓴다.
  const picked = Object.fromEntries(
    plan.items.map(({ id, options }) => {
      const choice = choices?.[id];
      return [id, Object.hasOwn(options, choice ?? '') ? choice : 'remote'];
    }),
  );
  const merged = resolvePlan(plan, picked, Date.now());
  plan.skipped.forEach((id) => delete merged[id]);

  const { [TEMP_ARTICLE_ITEM]: temp, ...modules } = merged;
  applyModules(store.dispatch, modules, { all: true });

  const current = store.getState()[TEMP_ID]?.storage;
  if (
    temp &&
    current &&
    !isSaveBlocked(TEMP_ID) &&
    !isEqual(current[TEMP_KEY], temp.storage[TEMP_KEY])
  ) {
    store.dispatch({ type: `${TEMP_ID}/$replace`, payload: temp.storage });
    flushPendingWrites();
  }

  // 다음 동기화가 첫 동기화처럼 동작하게 해, 되돌린 내용이 Drive의 삭제로 이어지지 않게 한다.
  writeLocal(SYNC_STATE_KEY, {
    epoch: crypto.randomUUID(),
    syncedAt: readLocal(SYNC_STATE_KEY)?.syncedAt,
  });
}

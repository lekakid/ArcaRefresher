// 수동·자동 동기화 실행. 파일은 새로 만들기만 하고, 갈라진 파일(head)은 합쳐서 올린다.
import configMenuInfo from 'core/ConfigMenu/info';
import {
  flushPendingWrites,
  getInstallId,
  getModifiedTimes,
  getValue,
  isSaveBlocked,
  isStateStale,
} from 'store/storage';
import {
  applyModules,
  decideItems,
  getHeldKey,
  getLocalModules,
  getModules,
  isEqual,
  mergeHeads,
  planModules,
  resolvePlan,
} from 'store/sync';
import {
  SYNC_EXCLUDED_KEY,
  SYNC_STATE_KEY,
  clearLocal,
  forgetSyncBase,
  readLocal,
  writeLocal,
} from 'store/sync/localData';

import { isConfigured, isLinked, unlink } from './auth';
import {
  STOP_CODES,
  clearAuto,
  createAuto,
  readAuto,
  writeAuto,
} from './autoState';
import { downloadFile, listFiles, removeFile, uploadFile } from './drive';
import SyncError from './errors';
import info from './info';
import { abortable, throwIfAborted } from './net';

const FORMAT = 1;
const MAX_HISTORY = 1000;
const KEEP_FILES = 5;
// 수동 작업이 다른 탭의 작업을 기다리는 시간
const LOCK_TIMEOUT = 10 * 1000;
// 바꾼 설정이 없을 때 자동으로 다시 확인하는 간격
const CHECK_INTERVAL = 5 * 60 * 1000;
const MAX_RETRY_DELAY = 60 * 60 * 1000;

const getLockName = () => `AR_SETTING_SYNC:${getInstallId()}`;

// 같은 설치본의 탭끼리 동시에 실행하지 않는다. 다른 탭이 실행 중이면 바로 끝낸다.
function withFreeLock(task) {
  return navigator.locks.request(
    getLockName(),
    { ifAvailable: true },
    (lock) => {
      if (!lock) throw new SyncError('busy');
      return task();
    },
  );
}

// 다른 탭의 작업이 끝나기를 잠시 기다린다. 시간 제한과 취소는 기다림에만 걸린다.
async function withLock(task, signal) {
  throwIfAborted(signal);
  const controller = new AbortController();
  const stop = () => controller.abort();
  const timer = setTimeout(stop, LOCK_TIMEOUT);
  signal?.addEventListener('abort', stop, { once: true });
  const endWait = () => {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  };
  let acquired = false;

  try {
    return await navigator.locks.request(
      getLockName(),
      { signal: controller.signal },
      () => {
        acquired = true;
        endWait();
        return task();
      },
    );
  } catch (error) {
    if (acquired || !controller.signal.aborted) throw error;
    throw new SyncError(signal?.aborted ? 'aborted' : 'busy');
  } finally {
    endWait();
  }
}

function checkSaveBlocked() {
  if (isSaveBlocked(info.id)) throw new SyncError('blocked');
}

function checkReady(signal) {
  throwIfAborted(signal);
  if (!isConfigured()) throw new SyncError('notConfigured');
  if (!isLinked()) throw new SyncError('loggedOut');
  checkSaveBlocked();
}

const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const isStringArray = (value) =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

function validateContent(content) {
  if (content.format > FORMAT) throw new SyncError('unsupported');
  if (
    content.format !== FORMAT ||
    typeof content.revision !== 'string' ||
    !isStringArray(content.parents) ||
    !isStringArray(content.history) ||
    !isObject(content.modules)
  ) {
    throw new SyncError('invalidData');
  }
  return content;
}

// 다른 파일의 부모가 아닌 파일
function findHeads(files) {
  const parents = new Set(files.flatMap((file) => file.parents));
  return files.filter(({ revision }) => !parents.has(revision));
}

// head들의 계보를 최근 것부터 번갈아 담는다. 맨 앞은 head의 revision이다.
function mergeHistory(lineages) {
  const length = Math.max(0, ...lineages.map((lineage) => lineage.length));
  const history = Array.from({ length }, (_, index) =>
    lineages.map((lineage) => lineage[index]),
  ).flat();

  return [...new Set(history.filter(Boolean))].slice(0, MAX_HISTORY);
}

// head를 모두 받아 하나로 합친다.
async function readRemote(signal, listed) {
  const files = listed ?? (await listFiles({ signal }));
  const download = async (file) =>
    validateContent(await downloadFile(file.fileId, { signal }));

  const heads = [];
  for (const file of findHeads(files)) {
    const content = await download(file);
    heads.push({
      revision: file.revision,
      modules: content.modules,
      lineage: [file.revision, ...content.history],
    });
  }

  let modules = heads[0]?.modules ?? {};
  const seen = new Set(heads[0]?.lineage);
  for (const head of heads.slice(1)) {
    const lineage = new Set(head.lineage);
    const common = files.findLast(
      ({ revision }) => seen.has(revision) && lineage.has(revision),
    );
    let ancestor = null;
    if (common) {
      try {
        ancestor = (await download(common)).modules;
      } catch (error) {
        // 공통 조상이 없어도 합칠 수 있다.
        if (error.code === 'aborted') throw error;
      }
    }
    modules = mergeHeads(getModules(), ancestor, modules, head.modules);
    head.lineage.forEach((revision) => seen.add(revision));
  }

  const newestFirst = heads.toReversed();
  return {
    modules,
    heads: newestFirst.map(({ revision }) => revision),
    history: mergeHistory(newestFirst.map(({ lineage }) => lineage)),
  };
}

async function fetchRemote(signal, listed) {
  try {
    return await readRemote(signal, listed);
  } catch (error) {
    // 목록을 본 뒤 다른 기기가 파일을 정리했으면 처음부터 한 번만 다시 읽는다.
    if (error.code !== 'notFound') throw error;
    return readRemote(signal);
  }
}

// 저장값이 없는데 이 탭의 값이 기준과 다르면, 이용자가 지운 것이 아니라
// 저장값이 밖에서 지워진 것이다. 나중에도 삭제로 보지 않도록 기준을 버린다.
function forgetLostBase(state) {
  flushPendingWrites();
  const base = readLocal(SYNC_STATE_KEY)?.base ?? {};
  const lost = Object.entries(base)
    .filter(([id, { storage: saved }]) => {
      const current = state[id]?.storage;
      return (
        current &&
        getValue(id) === undefined &&
        Object.keys(saved).some((key) => !isEqual(current[key], saved[key]))
      );
    })
    .map(([id]) => id);
  forgetSyncBase(lost);
}

// 지난 동기화 사본 중 원격이 거쳐 온 것만 병합의 기준으로 쓴다.
function readBase(history) {
  const known = new Set(history);
  return Object.fromEntries(
    Object.entries(readLocal(SYNC_STATE_KEY)?.base ?? {}).filter(([, entry]) =>
      known.has(entry?.revision),
    ),
  );
}

/**
 * 동기화에서 끈 모듈 id 목록
 */
export function readExcludedIds() {
  const ids = readLocal(SYNC_EXCLUDED_KEY);
  return isStringArray(ids) ? ids : [];
}

/**
 * 동기화에서 끌 모듈을 저장합니다.
 */
export function writeExcludedIds(ids) {
  const previous = new Set(readExcludedIds());
  writeLocal(SYNC_EXCLUDED_KEY, [...ids]);
  // 동기화 도중에 다시 바꾼 것을 구분할 수 있게 매번 다른 값을 쓴다.
  writeAuto({ dirty: crypto.randomUUID() });

  // 새로 끈 모듈은 다시 켰을 때 첫 동기화처럼 묻도록 기준을 지운다.
  const state = readLocal(SYNC_STATE_KEY);
  const added = ids.filter((id) => !previous.has(id));
  if (!state?.base || added.length === 0) return;

  const base = { ...state.base };
  added.forEach((id) => delete base[id]);
  writeLocal(SYNC_STATE_KEY, { ...state, base });
}

const omit = (object, ids) =>
  Object.fromEntries(Object.entries(object).filter(([id]) => !ids.has(id)));

// 시각만 다른 파일은 새로 올리지 않는다.
const withoutTimes = (modules) =>
  Object.fromEntries(
    Object.entries(modules).map(([id, entry]) => {
      if (!isObject(entry)) return [id, entry];
      const { modifiedAt: _, ...rest } = entry;
      return [id, rest];
    }),
  );

/**
 * 자동 동기화가 켜져 있을 때, 아직 올리지 않았을 수 있는 변경이 있는지 확인합니다.
 */
export function isPending(auto) {
  if (auto.dirty) return true;

  const excluded = new Set(readExcludedIds());
  const times = getModifiedTimes();
  return getModules().some(
    ({ id, sync }) => sync && !excluded.has(id) && times[id] !== auto.times[id],
  );
}

// 끈 모듈을 빼고 지금 설정과 원격 설정을 비교한다.
function planCurrent(store, remote) {
  forgetLostBase(store.getState());
  const excluded = new Set(readExcludedIds());
  const local = omit(getLocalModules(store.getState()), excluded);
  const plan = planModules({
    modules: getModules(),
    base: readBase(remote.history),
    local,
    remote: omit(remote.modules, excluded),
    prefer: 'newer',
  });

  return { ...plan, local, excluded };
}

// 저장한 뒤 다른 곳에서 쓰지 않는 파일을 지운다. 실패해도 동기화는 성공이다.
async function cleanUp(uploaded, signal) {
  try {
    const files = await listFiles({ signal, includeAll: true });
    const unique = new Map();
    const useless = [];
    files.forEach((file) => {
      if (!file.revision || unique.has(file.revision)) useless.push(file);
      else unique.set(file.revision, file);
    });

    const originals = [...unique.values()];
    const keep = new Set(findHeads(originals).map((file) => file.revision));
    if (uploaded) keep.add(uploaded);
    originals.toReversed().forEach(({ revision }) => {
      if (keep.size < KEEP_FILES) keep.add(revision);
    });
    useless.push(...originals.filter(({ revision }) => !keep.has(revision)));

    for (const { fileId } of useless) {
      await removeFile(fileId, { signal });
    }
  } catch (error) {
    console.warn('[SettingSync] 지난 파일을 정리하지 못함', error.code);
  }
}

const pickIds = (object, ids) =>
  Object.fromEntries(Object.entries(object).filter(([id]) => ids.has(id)));

const hasDiff = ({ added, removed, changed, settings, reordered }) =>
  Boolean(added || removed || changed || settings || reordered);

// 자동은 정규화나 모르는 키의 차이만으로 올리지 않는다. 버전이 다른 브라우저끼리
// 끝없이 주고받게 된다.
function needsUpload(remote, { local, items }, choices) {
  return (
    remote.heads.length > 1 ||
    Object.keys(local).some((id) => !Object.hasOwn(remote.modules, id)) ||
    items.some(
      ({ id, options }) =>
        Object.hasOwn(choices, id) && hasDiff(options[choices[id]].remote),
    )
  );
}

/**
 * 고른 대로 적용하고 올린 뒤 기록한다. 부르기 전의 확인부터 적용까지는 await 없이
 * 이어진다. held는 적용하지 않고 원격 값과 이전 기준을 그대로 둔다.
 * @return {Promise<{changed: boolean, uploaded: boolean, skipped: string[],
 *   revision: string, times: Object, current: boolean}>}
 */
async function commit({
  store,
  remote,
  plan,
  choices,
  held = [],
  automatic = false,
  epoch,
  signal,
}) {
  const { local, excluded, skipped } = plan;
  const kept = new Set(held.map(({ id }) => id));
  const result = resolvePlan(
    plan,
    {
      ...choices,
      ...Object.fromEntries(held.map(({ id }) => [id, 'remote'])),
    },
    Date.now(),
  );
  const applied = omit(result, new Set([...skipped, ...kept]));
  const changed = Object.entries(local).some(
    ([id, entry]) =>
      applied[id] && !isEqual(entry.storage, applied[id].storage),
  );
  if (changed) applyModules(store.dispatch, applied, { keepTimes: true });
  // 올리는 중에 바꾼 설정은 이 시각과 달라져 다음에 올라간다.
  const times = getModifiedTimes();

  // 끈 모듈과 보류한 모듈은 원격 값을 그대로 옮긴다.
  const merged = {
    ...pickIds(remote.modules, excluded),
    ...result,
    ...pickIds(remote.modules, kept),
  };
  const uploaded = automatic
    ? needsUpload(remote, plan, choices)
    : remote.heads.length !== 1 ||
      !isEqual(withoutTimes(merged), withoutTimes(remote.modules));
  let [revision] = remote.heads;
  if (uploaded) {
    revision = crypto.randomUUID();
    const parents = remote.heads;
    await uploadFile(
      {
        revision,
        parents,
        content: {
          format: FORMAT,
          revision,
          parents,
          history: remote.history,
          createdAt: Date.now(),
          modules: merged,
        },
      },
      { signal },
    );
  }

  // 그사이 다른 탭에서 설정을 가져왔으면 이번 결과를 기준으로 삼지 않는다.
  const current = isLinked() && readLocal(SYNC_STATE_KEY)?.epoch === epoch;
  if (current) {
    // 그사이 끈 모듈도 기준을 남기지 않는다.
    const ignored = new Set([
      ...skipped,
      ...excluded,
      ...readExcludedIds(),
      ...kept,
    ]);
    const base = Object.fromEntries(
      Object.entries(omit(merged, ignored)).map(([id, entry]) => [
        id,
        { revision, ...entry },
      ]),
    );
    writeLocal(SYNC_STATE_KEY, {
      epoch,
      syncedAt: Date.now(),
      revision,
      // 건너뛴 모듈과 보류한 모듈은 이전 기준을 그대로 둔다.
      base: { ...readLocal(SYNC_STATE_KEY)?.base, ...base },
    });
  }

  if (uploaded || !automatic) {
    await cleanUp(uploaded ? revision : null, signal);
  }
  return { changed, uploaded, skipped, times, current };
}

// 시작한 뒤에 다시 켜진 dirty는 남긴다.
const keepNewDirty = (dirty) => {
  const latest = readAuto()?.dirty;
  return latest === dirty ? undefined : latest;
};

async function synchronize({ store, chooseItems, signal, enableAuto }) {
  const epoch = readLocal(SYNC_STATE_KEY)?.epoch;
  const auto = enableAuto ? null : readAuto();
  const remote = await fetchRemote(signal);
  throwIfAborted(signal);

  // 자동이 켜져 있으면 정할 수 없는 항목만 묻는다.
  const split = ({ items }) => {
    if (!auto) return { choices: {}, questions: items };

    const { choices, held } = decideItems(items);
    const reasons = new Map(held.map(({ id, reason }) => [id, reason]));
    const questions = items
      .filter(({ id }) => reasons.has(id))
      .map((item) => ({
        ...item,
        recommended: null,
        reason: reasons.get(item.id),
      }));
    return { choices, questions };
  };

  let plan = planCurrent(store, remote);
  let { choices, questions } = split(plan);
  let asked = new Map();
  let answers = {};
  // 고르는 동안 설정이 바뀔 수 있어 다시 계획하고, 달라진 항목이 있으면 또 묻는다.
  while (questions.some((item) => !isEqual(asked.get(item.id), item))) {
    asked = new Map(questions.map((item) => [item.id, item]));
    answers = await abortable(
      Promise.resolve(chooseItems(structuredClone(questions))),
      signal,
    );
    if (!answers) throw new SyncError('aborted');
    plan = planCurrent(store, remote);
    ({ choices, questions } = split(plan));
  }

  // 여기부터 적용까지는 await 없이 이어서 한다.
  checkReady(signal);
  const { changed, uploaded, skipped, times, current } = await commit({
    store,
    remote,
    plan,
    choices: { ...answers, ...choices },
    epoch,
    signal,
  });

  if (enableAuto) {
    // 기준을 남기지 못했으면 다음 실행에서 처음부터 비교하게 한다.
    if (isLinked()) {
      createAuto(
        current
          ? { checkedAt: Date.now(), times }
          : { checkedAt: 0, times: {} },
      );
    }
  } else if (current) {
    writeAuto({
      checkedAt: Date.now(),
      times,
      dirty: keepNewDirty(auto?.dirty),
      held: undefined,
      heldKey: undefined,
      dismissedKey: undefined,
      failure: undefined,
      stopped: undefined,
    });
  }
  return { changed, uploaded, skipped };
}

// 지금 자동으로 실행할 때인지 확인한다.
function isDue(auto, trigger) {
  if (auto.stopped || auto.failure?.retryAt > Date.now()) return false;
  if (isPending(auto)) return true;
  if (trigger === 'edit') return false;

  const elapsed = Date.now() - auto.checkedAt;
  return elapsed < 0 || elapsed >= CHECK_INTERVAL;
}

async function autoSynchronize(store, trigger) {
  // 이용자가 설정을 바꿔 저장값이 다시 생기면 알 수 없으므로 열 때마다 확인한다.
  if (trigger === 'load') forgetLostBase(store.getState());

  const auto = readAuto();
  if (!auto || !isDue(auto, trigger)) return;

  // 꺼졌거나, 설정 창이 열렸거나, 낡은 탭이면 조용히 그만둔다.
  const canRun = () =>
    readAuto() !== null &&
    !store.getState()[configMenuInfo.id]?.open &&
    !isStateStale(store.getState());
  if (!canRun()) return;
  checkReady();

  const epoch = readLocal(SYNC_STATE_KEY)?.epoch;
  const files = await listFiles();
  // 지운 데이터를 자동으로 되살리지 않는다.
  if (files.length === 0) throw new SyncError('noData');

  const heads = findHeads(files);
  const latest = readAuto();
  if (
    latest &&
    heads.length === 1 &&
    heads[0].revision === readLocal(SYNC_STATE_KEY)?.revision &&
    !isPending(latest)
  ) {
    writeAuto({ checkedAt: Date.now(), failure: undefined });
    return;
  }

  const remote = await fetchRemote(undefined, files);
  if (remote.heads.length === 0) throw new SyncError('noData');

  // 여기부터 적용까지는 await 없이 이어서 한다.
  if (!canRun()) return;
  checkReady();
  const { dirty } = readAuto();
  const plan = planCurrent(store, remote);
  const { choices, held } = decideItems(plan.items);
  const { times, current } = await commit({
    store,
    remote,
    plan,
    choices,
    held,
    automatic: true,
    epoch,
  });
  if (!current) return;

  const blocked = held.length > 0;
  writeAuto({
    checkedAt: Date.now(),
    times,
    dirty: keepNewDirty(dirty),
    held: blocked ? held : undefined,
    heldKey: blocked ? getHeldKey(held, plan.entries) : undefined,
    dismissedKey: blocked ? readAuto()?.dismissedKey : undefined,
    failure: undefined,
  });
}

// 멈춰야 하는 오류면 그 코드를 돌려준다.
function recordFailure(error) {
  const code = error instanceof SyncError ? error.code : 'unknown';
  if (['busy', 'aborted', 'blocked'].includes(code)) return null;

  const auto = readAuto();
  if (!auto) return null;

  if (STOP_CODES.includes(code)) {
    writeAuto({ stopped: code, failure: undefined });
    return code;
  }

  if (code === 'unknown') console.error('[SettingSync]', error);
  const count = (auto.failure?.count ?? 0) + 1;
  const delay = Math.min(CHECK_INTERVAL * 2 ** (count - 1), MAX_RETRY_DELAY);
  writeAuto({ failure: { code, count, retryAt: Date.now() + delay } });
  return null;
}

/**
 * 조건이 맞으면 묻지 않고 동기화합니다. 오류는 던지지 않고 상태에 남깁니다.
 * @param {Object} options
 * @param {Object} options.store redux store
 * @param {'load'|'edit'|'close'} options.trigger 실행 시점
 * @return {Promise<string|null>} 이번에 자동 동기화를 멈췄으면 그 오류 코드
 */
export async function runAutoSync({ store, trigger }) {
  if (!readAuto() || !isConfigured()) return null;

  try {
    await withFreeLock(() => autoSynchronize(store, trigger));
    return null;
  } catch (error) {
    return recordFailure(error);
  }
}

/**
 * Drive와 설정을 동기화합니다.
 * @param {Object}      options
 * @param {Object}      options.store        redux store
 * @param {function}    options.chooseItems  서로 다른 항목(Item[])을 받아
 *                                           { [id]: 'merge' | 'local' | 'remote' },
 *                                           취소면 null을 돌려줌
 * @param {AbortSignal} [options.signal]
 * @param {boolean}     [options.enableAuto] 성공하면 자동 동기화를 켬
 * @return {Promise<{changed: boolean, uploaded: boolean, skipped: string[]}>}
 */
export async function runSync({
  store,
  chooseItems,
  signal,
  enableAuto = false,
}) {
  checkReady(signal);
  return withLock(
    () => synchronize({ store, chooseItems, signal, enableAuto }),
    signal,
  );
}

/**
 * Drive의 동기화 파일을 모두 지웁니다. 연결은 유지하고 자동 동기화는 끕니다.
 */
export async function deleteRemote({ signal } = {}) {
  clearAuto();
  return withLock(async () => {
    // 중간에 실패해도 최신 파일이 남도록 오래된 것부터 지운다.
    const files = await listFiles({ signal, includeAll: true });
    for (const { fileId } of files) {
      await removeFile(fileId, { signal });
    }
    clearLocal(SYNC_STATE_KEY);
  }, signal);
}

/**
 * 이 기기의 연결을 해제합니다. 끈 모듈 목록은 남깁니다.
 */
export function disconnect() {
  unlink();
  clearLocal(SYNC_STATE_KEY);
  clearAuto();
}

export function readSyncInfo() {
  return {
    configured: isConfigured(),
    linked: isLinked(),
    syncedAt: readLocal(SYNC_STATE_KEY)?.syncedAt ?? null,
  };
}

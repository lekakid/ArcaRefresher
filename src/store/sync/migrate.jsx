// 저장한 설정의 버전 변환. node에서 단독 실행해 검사하므로 '$'나 store를 import하지 않는다.

/** 이 버전 이상에서 저장한 설정만 변환합니다. */
export const MIN_SUPPORTED_VERSION = '3.42.0';

const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const getStepEnd = ({ from, to = from + 1 }) => to;

/**
 * 변환 단계가 읽는 다른 저장 키 목록
 */
export function getSourceKeys({ migrations = [] }) {
  return [...new Set(migrations.flatMap(({ sources = [] }) => sources))];
}

/**
 * 저장값을 현재 버전으로 바꿉니다. 입력은 바꾸지 않으며 예외를 던지지 않습니다.
 *
 * 저장된 버전 v가 from <= v < to인 단계를 실행하고 버전을 to로 바꿉니다.
 * @param {Object}    module
 * @param {string}    [module.id]           경고에 표시할 모듈 id
 * @param {Object}    module.defaultStorage
 * @param {Object[]}  [module.migrations]   { from, to, since, sources, migrate }
 * @param {number}    [module.minVersion]   읽을 수 있는 가장 낮은 저장 버전
 * @param {*}         value                 저장값
 * @param {function(string): *} [readSource] sources의 값을 읽는 함수
 * @return {{status: ('empty'|'current'|'migrated'|'newer'|'unreadable'), storage: *}}
 *   empty는 저장값과 출처가 모두 없음, unreadable은 변환할 수 없음
 */
export function migrateStorage(
  { id, defaultStorage, migrations = [], minVersion },
  value,
  readSource,
) {
  const unreadable = { status: 'unreadable', storage: undefined };

  try {
    const target = defaultStorage?.version || 0;
    const exists = (key) => (readSource?.(key) ?? null) !== null;
    let storage;
    let version;

    if (value === undefined || value === null) {
      const first = migrations.find(({ sources }) => sources?.some(exists));
      if (!first) return { status: 'empty', storage: undefined };
      version = first.from;
    } else {
      if (!isObject(value)) return unreadable;
      version = value.version || 0;
      if (!Number.isInteger(version)) return unreadable;
      if (version > target) return { status: 'newer', storage: value };
      // 변환이 필요 없는 모듈은 버전만 낮게 저장돼 있어도 그대로 쓴다.
      const needless = migrations.length === 0 && minVersion === undefined;
      if (version === target || needless) {
        return { status: 'current', storage: value };
      }
      if (version < (minVersion ?? migrations[0].from)) return unreadable;
      storage = structuredClone(value);
    }

    while (version < target) {
      const current = version;
      const step = migrations.find(
        (s) => s.from <= current && current < getStepEnd(s),
      );
      if (!step) return unreadable;

      const sources = Object.fromEntries(
        (step.sources ?? []).map((key) => [
          key,
          structuredClone(readSource?.(key) ?? undefined),
        ]),
      );
      const result = step.migrate(storage, sources);
      if (!isObject(result)) return unreadable;

      version = getStepEnd(step);
      storage = { ...result, version };
    }

    return { status: 'migrated', storage };
  } catch (error) {
    // 저장값이 남지 않도록 오류 이름만 남긴다.
    console.warn(`[${id}] 이전 버전의 설정을 변환하지 못함`, error.name);
    return unreadable;
  }
}

function compareRelease(a, b) {
  const left = a.split('.').map(Number);
  const right = b.split('.').map(Number);
  const index = left.findIndex((value, i) => value !== right[i]);
  return index < 0 ? 0 : left[index] - right[index];
}

/**
 * 변환 단계를 잘못 적었으면 예외를 던집니다. 개발 빌드에서만 부릅니다.
 */
export function validateMigrations(id, { defaultStorage, migrations = [] }) {
  if (migrations.length === 0) return;

  migrations.forEach((step, index) => {
    const prev = migrations[index - 1];
    if (prev && getStepEnd(prev) !== step.from) {
      throw new Error(`[${id}] 변환 단계가 이어지지 않음: ${step.from}`);
    }
    if (!step.since || compareRelease(step.since, MIN_SUPPORTED_VERSION) <= 0) {
      throw new Error(
        `[${id}] since가 ${MIN_SUPPORTED_VERSION} 이하인 변환은 제거해야 함`,
      );
    }
  });

  const last = getStepEnd(migrations[migrations.length - 1]);
  if (last !== (defaultStorage?.version || 0)) {
    throw new Error(`[${id}] 마지막 변환 단계가 version과 다름: ${last}`);
  }
}

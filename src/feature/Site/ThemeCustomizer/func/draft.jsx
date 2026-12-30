/**
 * 테마 편집의 초안. 저장하기 전까지 이 탭에만 있으며, 페이지를 옮겨도 이어진다.
 * 모든 함수는 입력을 바꾸지 않는다.
 */
import info from '../info';

const DRAFT_KEY = `${info.id}:draft`;
const DRAFT_VERSION = 1;
const MODES = ['light', 'dark'];

/**
 * @typedef {Object} DraftTheme
 * @property {string} id           초안 안에서만 쓰는 id
 * @property {string|null} origin  저장된 이름. 새로 추가한 테마는 null
 * @property {string} name
 * @property {boolean} single
 * @property {Object<string, string>} light
 * @property {Object<string, string>} dark
 */

/**
 * @typedef {Object} Draft
 * @property {number} version
 * @property {DraftTheme[]} themes
 * @property {string} current      전체 적용할 테마의 id. ''이면 기본 테마
 * @property {string} target       편집 중인 테마의 id. ''이면 기본 테마
 * @property {'light'|'dark'} mode 편집 중인 색상
 * @property {{theme: Object, current: string}} base  편집을 시작할 때의 저장값
 */

/**
 * 저장된 설정으로 초안을 만듭니다.
 * @param {{theme: Object, current: string}} storage
 * @param {{target?: string, mode?: string}} [options]  target은 테마의 이름
 * @return {Draft}
 */
export function createDraft(storage, { target = '', mode = 'light' } = {}) {
  const themes = Object.entries(storage.theme).map(([name, theme]) => ({
    id: crypto.randomUUID(),
    origin: name,
    name,
    single: theme.single,
    light: { ...theme.light },
    dark: { ...theme.dark },
  }));
  const idOf = (name) => themes.find((theme) => theme.name === name)?.id ?? '';
  const targetTheme = themes.find((theme) => theme.name === target);

  return {
    version: DRAFT_VERSION,
    themes,
    current: idOf(storage.current),
    target: targetTheme?.id ?? '',
    mode: targetTheme?.single ? 'light' : mode,
    base: { theme: storage.theme, current: storage.current },
  };
}

/** 편집 중인 테마. 기본 테마면 undefined */
export function getTarget(draft) {
  return draft.themes.find(({ id }) => id === draft.target);
}

const nameOf = (draft, id) =>
  draft.themes.find((theme) => theme.id === id)?.name ?? '';

// 바뀐 색만 모은다. 지운 색은 null
function diffColors(before, after) {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  return Object.fromEntries(
    [...keys]
      .filter((key) => before[key] !== after[key])
      .map((key) => [key, after[key] ?? null]),
  );
}

/**
 * 초안에서 바꾼 부분만 모읍니다. 다른 탭에서 바꾼 것을 덮어쓰지 않기 위해
 * 테마 전체가 아니라 이 값을 저장합니다.
 */
export function toChanges(draft) {
  const { base } = draft;
  const themes = draft.themes.flatMap(
    ({ origin, name, single, light, dark }) => {
      const prev = origin === null ? undefined : base.theme[origin];
      const change = {
        origin,
        name,
        light: diffColors(prev?.light ?? {}, light),
        dark: diffColors(prev?.dark ?? {}, dark),
      };
      if (single !== (prev?.single ?? false)) change.single = single;

      const changed =
        origin !== name ||
        'single' in change ||
        MODES.some((mode) => Object.keys(change[mode]).length > 0);
      return changed ? [change] : [];
    },
  );
  const kept = new Set(draft.themes.map(({ origin }) => origin));
  const removed = Object.keys(base.theme).filter((name) => !kept.has(name));

  const changes = { themes, removed };
  // 고른 테마의 이름만 바뀐 것은 저장할 때 따라간다.
  const currentTheme = draft.themes.find(({ id }) => id === draft.current);
  const isSame = currentTheme
    ? currentTheme.origin === base.current
    : base.current === '';
  if (!isSame) changes.current = nameOf(draft, draft.current);
  return changes;
}

/** 화면에 표시할 변경 개수 */
export function countChanges(draft) {
  const { themes, removed, current } = toChanges(draft);
  const count = themes.reduce((sum, change) => {
    if (change.origin === null) return sum + 1;
    return (
      sum +
      Number(change.origin !== change.name) +
      Number('single' in change) +
      Object.keys(change.light).length +
      Object.keys(change.dark).length
    );
  }, 0);
  return count + removed.length + Number(current !== undefined);
}

function patchColors(colors, patch) {
  return Object.fromEntries(
    Object.entries({ ...colors, ...patch }).filter(
      ([, color]) => color !== null,
    ),
  );
}

/**
 * 저장된 설정에 변경을 적용한 theme과 current를 반환합니다. 리듀서에서 쓰므로
 * 같은 입력에는 항상 같은 결과를 냅니다.
 */
export function applyChanges(storage, changes) {
  const byOrigin = new Map(
    changes.themes
      .filter(({ origin }) => origin !== null)
      .map((change) => [change.origin, change]),
  );
  const removed = new Set(changes.removed);
  const entries = [];
  const used = new Set(
    Object.keys(storage.theme).filter(
      (name) => !removed.has(name) && !byOrigin.has(name),
    ),
  );
  // 다른 탭에서 같은 이름을 먼저 썼으면 덮어쓰지 않고 번호를 붙인다.
  const claim = (name) => {
    let unique = name;
    for (let i = 2; used.has(unique); i += 1) unique = `${name} (${i})`;
    used.add(unique);
    return unique;
  };
  const renamed = new Map();
  const write = (prev, change) => {
    const name = claim(change.name);
    renamed.set(change.name, name);
    entries.push([
      name,
      {
        single: change.single ?? prev?.single ?? false,
        light: patchColors(prev?.light, change.light),
        dark: patchColors(prev?.dark, change.dark),
      },
    ]);
    return name;
  };

  let { current } = storage;
  Object.entries(storage.theme).forEach(([name, theme]) => {
    if (removed.has(name)) return;
    const change = byOrigin.get(name);
    if (!change) {
      entries.push([name, theme]);
      return;
    }
    const nextName = write(theme, change);
    if (storage.current === name) current = nextName;
  });
  // 다른 탭에서 지운 테마는 되살리지 않는다.
  changes.themes
    .filter(({ origin }) => origin === null)
    .forEach((change) => write(undefined, change));

  if (changes.current !== undefined) {
    current = renamed.get(changes.current) ?? changes.current;
  }
  const theme = Object.fromEntries(entries);
  return { theme, current: Object.hasOwn(theme, current) ? current : '' };
}

/** 이 탭에 남은 초안을 읽습니다. 없거나 읽을 수 없으면 null */
export function readDraft() {
  try {
    const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY));
    return draft?.version === DRAFT_VERSION ? draft : null;
  } catch {
    return null;
  }
}

/** 초안을 이 탭에 남깁니다. null이면 지웁니다. */
export function writeDraft(draft) {
  try {
    if (draft) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    else sessionStorage.removeItem(DRAFT_KEY);
  } catch (error) {
    console.warn(`[${info.id}] 편집 중인 테마를 보관하지 못함`, error);
  }
}

// 실행부와 설정 화면이 같은 기준으로 판단하기 위한 순수 함수

export const DISABLED = 'DISABLED';

export function toKeyMap(keyTable) {
  return Object.fromEntries(keyTable.map(({ action, key }) => [action, key]));
}

export function getAppliedKey({ action, defaultKey }, keyMap) {
  const key = keyMap[action] || defaultKey;
  return key === DISABLED ? undefined : key;
}

function isActiveOn({ active }, page) {
  return !active || active.includes(page);
}

function isOverlapping(a, b) {
  if (!a.active || !b.active) return true;
  return a.active.some((page) => b.active.includes(page));
}

/**
 * 누른 키로 실행할 동작 하나를 찾습니다.
 * 사용자가 지정한 키가 기본 키보다 우선하고, 순위가 같으면 목록에서 앞선 동작입니다.
 */
export function findAction(actions, keyMap, code, page, isRunnable) {
  const candidates = actions.filter(
    (item) =>
      getAppliedKey(item, keyMap) === code &&
      isActiveOn(item, page) &&
      isRunnable(item),
  );

  return candidates.find(({ action }) => keyMap[action]) ?? candidates[0];
}

/**
 * 같은 페이지에서 같은 키를 쓰는 동작을 찾습니다.
 * @return {Object<string, string[]>} 동작 이름별로 겹치는 동작의 label 목록
 */
export function findConflicts(actions, keyMap) {
  return Object.fromEntries(
    actions.map((item) => {
      const key = getAppliedKey(item, keyMap);
      const labels = actions
        .filter(
          (other) =>
            key &&
            other !== item &&
            getAppliedKey(other, keyMap) === key &&
            isOverlapping(item, other),
        )
        .map(({ label }) => label);

      return [item.action, labels];
    }),
  );
}

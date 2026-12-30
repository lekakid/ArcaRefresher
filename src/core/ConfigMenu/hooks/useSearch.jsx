import { createContext, useContext, useMemo } from 'react';

// 검색어 토큰과, 현재 위치의 상위 문구(메뉴 이름, 구역 제목)
export const SearchContext = createContext({ tokens: [], labels: [] });

const MATCH = '[data-config-match]';
const COLLAPSE = '[data-config-collapse]';
// 자신이나 하위 설정이 일치해, 바로 뒤의 ConfigCollapse와 함께 보이는 상위 설정
const PARENT = `:is(${MATCH}:has(+ ${COLLAPSE}), :has(+ ${COLLAPSE} ${MATCH}))`;
// 상위 설정이 일치해 모든 하위 설정이 보이는 ConfigCollapse
const EXPANDED = `${MATCH} + ${COLLAPSE}`;
// 뒤에 보이는 행이 남아 있는 요소
const FOLLOWED = `:has(~ ${MATCH}, ~ * ${MATCH})`;

function getRowSx(matched, divider) {
  // 마지막으로 보이는 행에는 구분선을 긋지 않는다
  const dividerSelector = divider
    ? `&${PARENT}, &${FOLLOWED}, ${COLLAPSE}${FOLLOWED} &, ${EXPANDED} &:not(:last-child)`
    : `&${PARENT}`;

  return {
    borderBottom: 'none',
    [dividerSelector]: { borderBottom: '1px solid', borderColor: 'divider' },
    // 상위 설정과 하위 설정 중 한쪽이 일치하면 다른 쪽도 함께 보여준다
    ...(!matched && {
      [`&:not(${PARENT}, ${EXPANDED} *)`]: { display: 'none' },
    }),
  };
}

export function tokenize(query) {
  return query.toLowerCase().split(/\s+/).filter(Boolean);
}

export function useSearching() {
  return useContext(SearchContext).tokens.length > 0;
}

/** 상위 문구에 label을 더한 context 값을 만듭니다. */
export function useSearchScope(label) {
  const parent = useContext(SearchContext);

  return useMemo(
    () =>
      label
        ? { tokens: parent.tokens, labels: [...parent.labels, label] }
        : parent,
    [parent, label],
  );
}

/**
 * 행의 문구가 검색어와 일치하는지 확인합니다.
 * @param {string[]} [texts]    행의 문구
 * @param {boolean}  [divider]  행의 구분선 여부
 * @return {{searchSx: (object|undefined), matchProps: (object|undefined)}}
 */
export function useSearchRow(texts = [], divider = false) {
  const { tokens, labels } = useContext(SearchContext);
  if (!tokens.length) return { searchSx: undefined, matchProps: undefined };

  // 서로 다른 문구가 이어 붙어 일치하지 않도록 줄바꿈으로 구분한다
  const target = [...labels, ...texts]
    .map((text) => text.toLowerCase().replace(/\s+/g, ''))
    .join('\n');
  const matched = tokens.every((token) => target.includes(token));

  return {
    searchSx: getRowSx(matched, divider),
    matchProps: matched ? { 'data-config-match': true } : undefined,
  };
}

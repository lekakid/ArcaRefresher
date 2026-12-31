import { alpha } from '@mui/material/styles';

// 그룹 이름(문자열)과 겹치지 않는 '전체', '그룹 없음' 보기의 값
export const ALL = 0;
export const NONE = 1;

/** 저장된 채널 정보에 일부 키가 없을 수 있으므로 기본값을 채워 읽는다. */
export const getChannelInfo = (table, id) => {
  const data = table[id];
  return {
    memo: data?.memo ?? '',
    groups: data?.groups ?? [],
    best: Boolean(data?.best),
    cut: Number(data?.cut) || 0,
  };
};

/** 이름이나 메모에 검색어가 있는지 대소문자 없이 확인한다. */
export const matchChannel = (label, memo, query) => {
  const keyword = query.trim().toLowerCase();
  return [label, memo].some((text) => text.toLowerCase().includes(keyword));
};

/** 강조 글자색. 주변의 일반 글자보다 흐려 보이지 않게 테마별로 보정 */
export const accentColor = ({ palette }) =>
  palette.mode === 'dark' ? palette.common.white : palette.primary.dark;

/** 개념글, 추천 컷 아이콘의 노란색 */
export const bestColor = ({ palette }) =>
  palette.mode === 'dark' ? '#ffca28' : '#f2b200';

/** 개념글, 추천 컷 글자색. 밝은 배경에서도 읽히게 더 짙은 색을 씀 */
export const bestTextColor = ({ palette }) =>
  palette.mode === 'dark' ? '#ffca28' : '#8f6400';

/** 옅은 강조 배경색 */
export const tintColor = ({ palette }) =>
  alpha(palette.primary.main, palette.mode === 'dark' ? 0.24 : 0.16);

/** 모바일 윗줄에서 그룹 버튼과 나란히 놓는 아이콘 버튼 */
export const outlinedIconSx = {
  width: 40,
  height: 40,
  border: 1,
  borderColor: 'divider',
  borderRadius: 1,
};

// 다운로드 팝업에서 함께 쓰는 색과 계산

// 밝은 테마와 어두운 테마 모두에서 읽히는 색
export const errorColor = (theme) =>
  theme.palette.mode === 'dark'
    ? theme.palette.error.light
    : theme.palette.error.dark;

export const progressSx = {
  '@media (prefers-reduced-motion: reduce)': {
    '& .MuiLinearProgress-bar': { animation: 'none', transition: 'none' },
    '&.MuiLinearProgress-indeterminate': { opacity: 0.4 },
  },
};

// 받은 비율(0~1). 전체 크기를 모르면 0이다.
export function getRatio(loaded, total) {
  if (!(total > 0)) return 0;
  return Math.min(Math.max(loaded / total, 0), 1);
}

import info from '../info';
import { getRatio } from './popupStyle';

export const selectCount = (status) => (state) =>
  state[info.id].download?.items.filter((item) => item.status === status)
    .length ?? 0;

export const selectOkCount = selectCount('ok');
export const selectFailCount = selectCount('fail');

// 전체 진행률(0~100). 처리한 장수에 현재 항목의 비율을 더한다.
export function selectPercent(state) {
  const { download } = state[info.id];
  if (!download) return 0;

  const { status, items } = download;
  if (status !== 'running') return 100;

  const sum = items.reduce((acc, item) => {
    if (item.status === 'ok' || item.status === 'fail') return acc + 1;
    return acc + getRatio(item.loaded, item.total);
  }, 0);
  return (sum / items.length) * 100;
}

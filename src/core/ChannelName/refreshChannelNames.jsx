import { addNames, cache } from './cache';
import loadChannelList from './channelList';
import { updateIcons } from './icon';

const NEXT_KEY = 'nextFetchAt';
const RETRY_INTERVAL = 60 * 60 * 1000;
const REFRESH_INTERVAL = 7 * 24 * 60 * 60 * 1000;

let pending = null;

async function fetchNames(dispatch) {
  const nextAt = await cache.get(NEXT_KEY);
  if (Date.now() < nextAt) return;

  // 여러 탭이 함께 요청하지 않도록 실패한 것으로 먼저 기록한다.
  // 기록할 수 없으면 페이지마다 요청하게 되므로 요청하지 않는다.
  if (!(await cache.set(NEXT_KEY, Date.now() + RETRY_INTERVAL))) return;

  const { names, icons } = await loadChannelList();
  await addNames(dispatch, names);
  await cache.set(NEXT_KEY, Date.now() + REFRESH_INTERVAL);

  // 아이콘 갱신은 이름 갱신의 결과에 영향을 주지 않도록 기다리지 않는다.
  updateIcons(icons);
}

/**
 * 채널 목록을 받아 이름표를 갱신합니다. 받은 지 7일(실패하면 1시간)이 지나기 전에는 요청하지 않습니다.
 * 던지지 않습니다.
 * @param {function} dispatch   스토어의 dispatch
 * @returns {Promise<void>}
 */
export default function refreshChannelNames(dispatch) {
  pending ??= fetchNames(dispatch)
    .catch((error) => {
      console.warn('[ChannelName] 채널 목록을 받아오지 못했습니다.', error);
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}

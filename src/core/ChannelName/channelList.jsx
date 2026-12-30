/**
 * 채널 목록(/channels) 요청. 이름과 아이콘 갱신이 결과를 함께 쓴다.
 */
import { releaseDocument } from 'func/dom';
import { request } from 'func/http';
import { getSignature } from 'func/imageUrl';

import { getSlug, readIcons, toNames } from './parse';

const LIST_URL = 'https://arca.live/channels';
const TIMEOUT = 30 * 1000;
const RETRY_INTERVAL = 60 * 60 * 1000;
// 기기 시계가 빨라도 받자마자 다시 요청하지 않게 하는 최소 보관 시간
const MIN_KEEP = 5 * 60 * 1000;

let memo = null;

async function fetchList() {
  const { status, response } = await request(LIST_URL, {
    responseType: 'document',
    timeout: TIMEOUT,
  });
  if (status !== 200) throw new Error(`HTTP ${status}`);

  const names = toNames(
    [
      ...response.querySelectorAll('.board-item a.title[data-channel-name]'),
    ].map((a) => [getSlug(a), a.dataset.channelName]),
  );
  const icons = readIcons(response);
  releaseDocument(response);
  if (Object.keys(names).length === 0)
    throw new Error('채널을 찾지 못했습니다.');

  return { names, icons };
}

// 가장 먼저 만료되는 아이콘 주소의 시각
function getStaleAt(icons) {
  const expires = [...icons.values()]
    .map((url) => Number(getSignature(url)?.expires) * 1000)
    .filter(Number.isFinite);
  const earliest = expires.length
    ? expires.reduce((a, b) => Math.min(a, b))
    : Date.now() + RETRY_INTERVAL;
  return Math.max(earliest, Date.now() + MIN_KEEP);
}

/**
 * 이 페이지에서 받은 채널 목록을 돌려줍니다. 진행 중인 요청은 함께 쓰고,
 * 아이콘 주소가 만료됐거나 실패한 지 1시간이 지난 경우에만 다시 요청합니다.
 * @returns {Promise<{names: Object<string, string>, icons: Map<string, URL>}>}
 */
export default function loadChannelList() {
  if (!memo || Date.now() >= memo.staleAt) {
    const current = { staleAt: Infinity };
    current.promise = fetchList().then(
      (list) => {
        current.staleAt = getStaleAt(list.icons);
        return list;
      },
      (error) => {
        current.staleAt = Date.now() + RETRY_INTERVAL;
        throw error;
      },
    );
    memo = current;
  }
  return memo.promise;
}

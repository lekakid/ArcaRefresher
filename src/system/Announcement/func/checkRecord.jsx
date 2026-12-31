import {
  CHECK_INTERVAL,
  CHECK_RECORD_KEY,
  MAX_CHECK_INTERVAL,
} from '../constants';

// localStorage를 쓸 수 없을 때를 위해 이 탭의 기록도 남긴다
let memory = { at: 0, fails: 0 };

function readStored() {
  try {
    const value = JSON.parse(localStorage.getItem(CHECK_RECORD_KEY));
    if (Number.isFinite(value?.at) && Number.isInteger(value.fails)) {
      return { at: value.at, fails: Math.max(value.fails, 0) };
    }
  } catch (_) {
    // 막혔거나 깨진 값은 없는 것으로 본다
  }
  return null;
}

// 미래 시각의 기록은 버리고 가장 최근 것을 고른다
function readRecord(now) {
  return [readStored(), memory]
    .filter((record) => record && record.at <= now)
    .reduce((latest, record) => (record.at > latest.at ? record : latest), {
      at: 0,
      fails: 0,
    });
}

function writeRecord(record) {
  memory = record;
  try {
    localStorage.setItem(CHECK_RECORD_KEY, JSON.stringify(record));
  } catch (_) {
    // 저장하지 못하면 이 탭의 기록만 쓴다
  }
}

/**
 * 다음 확인까지 남은 시간. 지금 확인해야 하면 0
 *
 * @param {number}  now   현재 시각
 * @param {boolean} empty 가진 목록이 없는지 여부. 없으면 실패한 적이 없는 한 바로 확인한다
 */
export function getWaitTime(now, empty) {
  const { at, fails } = readRecord(now);
  if (empty && fails === 0) return 0;

  const interval = Math.min(CHECK_INTERVAL * 2 ** fails, MAX_CHECK_INTERVAL);
  return Math.max(at + interval - now, 0);
}

/**
 * 다른 탭이 같이 요청하지 않도록 확인 시작을 기록합니다.
 * @return {function(boolean): void} 성공 여부를 기록하는 함수
 */
export function startCheck(now) {
  const { fails } = readRecord(now);
  writeRecord({ at: now, fails });
  return (ok) => writeRecord({ at: now, fails: ok ? 0 : fails + 1 });
}

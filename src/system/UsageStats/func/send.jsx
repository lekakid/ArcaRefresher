import { flushPendingWrites, getValue } from 'store/storage';
import { removeUsage } from 'store/usage';
import { request } from 'func/http';

import { selectStopped } from '../../Announcement/useStopped';
import { LOCK_NAME, REQUEST_TIMEOUT, STATS_URL } from '../constants';
import info from '../info';
import { readRecord, writeRecord } from './record';
import { buildReport } from './report';
import { getFailure, getKstDate, isDue, isSuccess } from './schedule';

// 이 탭의 상태와 저장값이 모두 동의인지 확인
function isConsented(store) {
  flushPendingWrites();
  return (
    store.getState()[info.id].storage.send === true &&
    getValue(info.id)?.send === true
  );
}

function canSend(store) {
  return (
    isConsented(store) &&
    !selectStopped(store.getState()) &&
    document.visibilityState === 'visible'
  );
}

async function post(body) {
  try {
    const { status } = await request(STATS_URL, {
      method: 'POST',
      data: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json' },
      anonymous: true,
      timeout: REQUEST_TIMEOUT,
    });
    return status;
  } catch (_) {
    return 0;
  }
}

async function sendReport(store) {
  if (!canSend(store)) return;

  const now = Date.now();
  const record = readRecord();
  if (!isDue(record, now)) return;

  const today = getKstDate(now);
  const { payload, sentUsage } = buildReport(store.getState(), record, today);
  // 같은 날 다시 보낼 때는 같은 번호를 써서 두 번 세지 않게 한다
  const id =
    record.pending?.date === today ? record.pending.id : crypto.randomUUID();
  writeRecord({ pending: { date: today, id }, turnedOff: false });

  if (!canSend(store)) return;
  const status = await post({ id, ...payload });

  if (!isSuccess(status)) {
    writeRecord(getFailure(readRecord(), status, Date.now()));
    console.warn(`[UsageStats] 사용 통계를 보내지 못했습니다. (${status})`);
    return;
  }

  // 서버가 받았으므로 날짜는 남긴다. 기다리는 동안 껐으면 나머지는 되살리지 않는다.
  const current = readRecord();
  const alive = isConsented(store) && !current.turnedOff;
  writeRecord({
    date: today,
    pending: undefined,
    rejected: undefined,
    failure: undefined,
    ...(alive && payload.weekly && { weeklySent: true }),
  });
  if (alive && sentUsage) removeUsage(sentUsage);
}

/**
 * 보낼 때가 됐으면 보냅니다. 여러 탭 중 하나만 보냅니다.
 */
export default async function trySendReport(store) {
  if (!STATS_URL || !navigator.locks) return;
  if (!isDue(readRecord(), Date.now())) return;

  await navigator.locks.request(
    LOCK_NAME,
    { ifAvailable: true },
    async (lock) => {
      if (lock) await sendReport(store);
    },
  );
}

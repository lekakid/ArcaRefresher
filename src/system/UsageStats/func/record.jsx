// 보낸 날짜와 재시도 상태. 탭끼리 공유하는 이 기기만의 값이다.
import { USAGE_REPORT_KEY, readLocal, writeLocal } from 'store/sync/localData';
import { clearUsage } from 'store/usage';

/**
 * @return {{
 *   date?: string,          마지막으로 성공한 날짜
 *   weeklySent?: boolean,   동의한 뒤 주간 보고를 보냈는지
 *   turnedOff?: boolean,    마지막 요청 뒤에 껐는지
 *   pending?: {date: string, id: string},  아직 보내지 못한 보고의 번호
 *   rejected?: string,      서버가 거절해 더 보내지 않는 날짜
 *   failure?: {count: number, retryAt: number}
 * }}
 */
export function readRecord() {
  const value = readLocal(USAGE_REPORT_KEY);
  return value !== null && typeof value === 'object' ? value : {};
}

export function writeRecord(changes) {
  writeLocal(USAGE_REPORT_KEY, { ...readRecord(), ...changes });
}

/**
 * 전송을 끈 뒤의 정리. 같은 날 다시 켜도 두 번 세지 않게 마지막 날짜는 남깁니다.
 */
export function resetRecord() {
  clearUsage();
  const { weeklySent, turnedOff } = readRecord();
  if (weeklySent || !turnedOff) {
    writeRecord({ weeklySent: false, turnedOff: true });
  }
}

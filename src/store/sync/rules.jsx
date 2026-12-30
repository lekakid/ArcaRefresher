// 병합 규칙. 순수 데이터라 함수를 담지 않는다.

/** 통째로 비교 */
export const atomic = Object.freeze({ type: 'atomic' });

/** 원시값 배열. 값 단위로 추가와 삭제를 병합 */
export const set = Object.freeze({ type: 'set' });

/** 객체 배열. keyField 값으로 항목을 짝지음 */
export const list = (keyField, childRule = atomic) =>
  Object.freeze({ type: 'list', keyField, childRule });

/** 객체. 키 단위로 병합 */
export const map = (childRule = atomic) =>
  Object.freeze({ type: 'map', childRule });

/** 정해진 필드의 객체. 규칙이 없는 필드는 atomic */
export const record = (fields) => Object.freeze({ type: 'record', fields });

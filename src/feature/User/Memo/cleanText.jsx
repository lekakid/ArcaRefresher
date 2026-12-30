// 텍스트 편집 모드가 칸을 '::'로 나누므로 메모와 색상에 '::'가 들어가지 않게 한다.

export const collapseColons = (value) => value.replace(/:{2,}/g, ':');

/**
 * 연속된 ':'를 하나로 줄이고 끝의 ':'를 지웁니다.
 * 끝에 ':'가 남으면 뒤에 붙는 구분자와 이어져 다음 칸이 깨집니다.
 * @param {*} value 메모나 색상. 문자열이 아니면 그대로 돌려준다.
 */
export default function cleanText(value) {
  if (typeof value !== 'string') return value;
  return collapseColons(value).replace(/:$/, '');
}

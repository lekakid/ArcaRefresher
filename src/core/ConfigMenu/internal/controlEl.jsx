// 설정 버튼의 렌더 컨테이너. 안내 말풍선의 기준 위치로도 쓴다.
const controlEl = document.createElement('li');

export function isControlVisible() {
  return controlEl.getClientRects().length > 0;
}

export default controlEl;

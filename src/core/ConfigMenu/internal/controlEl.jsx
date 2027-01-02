// 설정 버튼의 렌더 컨테이너. 안내 말풍선의 기준 위치로도 쓴다.
const controlEl = document.createElement('li');

// @temporary 4.1.0 설정 버튼 이동 안내
export function isControlVisible() {
  return controlEl.getClientRects().length > 0;
}

export default controlEl;

// Firefox는 Shift를 누른 우클릭을 브라우저 메뉴 전용으로 쓰고 contextmenu 이벤트를 보내지 않는다.
export const SHIFT_CLICK_SUPPORTED = !/\bFirefox\//.test(navigator.userAgent);

/**
 * 저장된 메뉴 호출 방식을 현재 브라우저에서 동작하는 방식으로 바꿉니다.
 *
 * 저장값은 다른 브라우저와 동기화될 수 있으므로 고치지 않고 읽을 때만 바꿉니다.
 * @param {string} interactionType  저장된 호출 방식(r, sr, cr)
 * @return {string}                 실제로 사용할 호출 방식
 */
export function getInteractionType(interactionType) {
  if (interactionType === 'sr' && !SHIFT_CLICK_SUPPORTED) return 'r';
  return interactionType;
}

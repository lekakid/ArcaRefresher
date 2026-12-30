/**
 * 이름 입력칸의 onKeyDown 핸들러를 만듭니다. Enter로 확정하고 Escape로 취소합니다.
 * @param {object} handlers
 * @param {() => void} handlers.onSubmit
 * @param {() => void} handlers.onCancel
 */
export function createInputKeyHandler({ onSubmit, onCancel }) {
  return (e) => {
    // 한글 조합 중의 Enter, Escape는 무시. 다이얼로그에도 전달하지 않는다.
    if (e.nativeEvent.isComposing) {
      e.stopPropagation();
      return;
    }
    if (e.key === 'Escape') {
      // 입력만 취소하고 다이얼로그는 닫지 않음
      e.preventDefault();
      e.stopPropagation();
      onCancel();
      return;
    }
    if (e.key === 'Enter' && e.target.type === 'text') {
      // 되돌려 받은 포커스의 버튼이 눌리지 않게 함
      e.preventDefault();
      onSubmit();
    }
  };
}

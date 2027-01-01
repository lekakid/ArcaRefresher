const parser = new DOMParser();

export function getDocument(source) {
  return parser.parseFromString(source, 'text/html');
}

/**
 * getDocument로 만든 문서를 다 쓴 뒤에 부른다.
 * Chrome은 audio, video가 있는 문서를 해제하지 않아 파싱할 때마다 메모리에 쌓인다.
 * 화면에 옮길 요소는 문서에서 먼저 떼어 내야 그 안의 영상이 지워지지 않는다.
 */
export function releaseDocument(target) {
  target.querySelectorAll('audio, video').forEach((e) => e.remove());
}

/**
 * 글자를 입력하는 요소인지 확인한다.
 * Chrome에서 채널 위키의 편집기는 contenteditable 없이 EditContext로 입력을 받는다.
 */
export function isTextField(element) {
  return (
    element.matches('input, textarea, [contenteditable]') ||
    !!element.editContext
  );
}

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

export function serializeText(rootElement) {
  try {
    const result = [...rootElement.childNodes]
      .map((child) => {
        if (child.classList?.contains('badge')) {
          return '';
        }
        if (child.classList?.contains('twemoji')) {
          return child.alt;
        }

        return child.textContent;
      })
      .join('')
      .replace(/\s+/g, ' ')
      .trim();

    return result;
  } catch (_) {
    return '';
  }
}

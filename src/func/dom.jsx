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

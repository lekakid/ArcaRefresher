/**
 * 서명이 없거나 만료되는 이미지를 에디터에서 blob 주소로 보여준다.
 * 임시 저장과 등록에 쓰는 html에는 원래 주소를 남긴다.
 */

// 원래 주소 -> 미리보기 { blob, preview }
const previews = new Map();
// 에디터에 넣은 blob 주소 -> { url, poster }. poster는 영상에 원래 있던 값이며 없으면 null
const sources = new Map();
// 원래 poster가 있던 영상의 '주소 + poster' -> blob 주소
const posterPreviews = new Map();
const hookedEditors = new WeakSet();

// html 속성값과 같은 방식으로 이스케이프한다.
const escapeAttribute = (value) =>
  value.replaceAll('&', '&amp;').replaceAll('"', '&quot;');

function restoreUrls(html) {
  let result = html;
  sources.forEach(({ url, poster }, preview) => {
    if (poster !== null) {
      result = result.split(preview).join(escapeAttribute(poster));
      return;
    }
    result = result
      .split(` poster="${preview}"`)
      .join('')
      .split(preview)
      .join(escapeAttribute(url));
  });
  return result;
}

// 영상마다 원래 poster로 되돌릴 수 있게 poster별로 blob 주소를 나눈다.
function getPosterPreview(url, poster, blob) {
  const id = JSON.stringify([url, poster]);
  let preview = posterPreviews.get(id);
  if (!preview) {
    preview = URL.createObjectURL(blob);
    posterPreviews.set(id, preview);
    sources.set(preview, { url, poster });
  }
  return preview;
}

/** 등록한 미리보기를 에디터에 적용한다. */
export function showPreviews(editor) {
  // 테마 전환 등으로 에디터가 이미 제거된 경우
  if (!editor.el) return;
  editor.el.querySelectorAll('img, video').forEach((element) => {
    const url = element.getAttribute('src');
    const entry = previews.get(url);
    if (!entry) return;

    if (element.tagName === 'VIDEO') {
      // 영상은 주소를 두고 poster만 바꿈
      const poster = element.getAttribute('poster');
      if (sources.has(poster)) return;
      element.setAttribute(
        'poster',
        poster === null
          ? entry.preview
          : getPosterPreview(url, poster, entry.blob),
      );
    } else {
      element.setAttribute('src', entry.preview);
    }
    // 표시가 남아 있으면 다음 붙여넣기 때 blob 이미지를 새로 업로드함
    element.removeAttribute('data-fr-image-pasted');
  });
}

/** 원래 주소의 미리보기를 등록한다. 이미 등록한 주소는 처음 것을 그대로 쓴다. */
export function registerPreview(url, blob) {
  if (previews.has(url)) return;
  const preview = URL.createObjectURL(blob);
  previews.set(url, { blob, preview });
  sources.set(preview, { url, poster: null });
}

/** 원래 주소로 등록한 Blob. 없으면 undefined */
export const findPreviewBlob = (url) => previews.get(url)?.blob;

/** 에디터의 html을 읽거나 붙여넣을 때 원래 주소가 쓰이게 한다. */
export function hookEditor(editor) {
  if (!editor || hookedEditors.has(editor)) return;
  hookedEditors.add(editor);

  // 임시 저장과 등록에는 원래 주소를 사용
  editor.events.on('html.get', restoreUrls);
  // blob 주소를 붙여넣으면 새 파일로 업로드되므로 되돌림
  editor.events.on('paste.beforeCleanup', restoreUrls);
  editor.events.on('drop.beforeCleanup', restoreUrls);
  // 업로드 검사가 끝난 다음에 미리보기를 다시 적용
  editor.events.on('paste.after', () => {
    setTimeout(() => showPreviews(editor));
  });
}

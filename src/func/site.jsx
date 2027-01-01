import { COMMENT_INPUT } from 'constants/selector';

/**
 * 글머리 링크에서 글머리 id를 얻습니다.
 * 저장된 설정의 키로 쓰이므로 %2F 등은 디코딩하지 않고 둡니다.
 * @param {HTMLAnchorElement} element 글머리 링크
 * @returns {string}
 */
export function getCategoryId(element) {
  if (!element.href.includes('category=')) return '글머리없음';

  const id = decodeURI(element.href.split('category=')[1].split('&')[0]);
  return id || '글머리없음';
}

/**
 * 게시판의 글머리 탭에서 글머리 목록을 읽습니다.
 * 전체 글머리 링크는 화면 문구 대신 '글머리없음'으로 표시합니다.
 * @returns {{ id: string, name: string }[]}
 */
export function readCategories() {
  return [...document.querySelectorAll('.board-category a')].map((element) => ({
    id: getCategoryId(element),
    name: element.href.includes('category=')
      ? element.textContent
      : '글머리없음',
  }));
}

export const COMMENT_LOSS_WARNING =
  '페이지가 새로고침되어 작성 중인 내용이 사라질 수 있습니다.';

/**
 * 작성 중인 댓글이 있는지 확인합니다.
 * 글쓰기 화면은 사이트가 직접 이탈 확인 창을 띄우므로 확인하지 않는다.
 */
export function isWritingComment() {
  return [...document.querySelectorAll(COMMENT_INPUT)].some(
    (input) => !!input.value?.trim(),
  );
}

// 사이트의 스크랩 버튼은 input에서 읽지만, 게시판 목록에는 input이 없는 채널이 있어 알림 메뉴의 값도 쓴다.
function getCsrfToken() {
  return (
    document.querySelector('input[name="_csrf"]')?.value ||
    document.querySelector('#removeAllBtn')?.dataset.csrf ||
    ''
  );
}

/**
 * 게시물을 스크랩하거나, 이미 스크랩했으면 취소합니다. 실패하면 던집니다.
 * @param {string} slug               채널 ID
 * @param {string|number} articleId   게시물 번호
 * @return {Promise<boolean>}         요청 뒤의 스크랩 여부
 */
export async function toggleScrap(slug, articleId) {
  const params = new URLSearchParams({
    slug,
    articleId,
    _csrf: getCsrfToken(),
  });
  const response = await fetch(`/api/scrap?${params}`);
  const { result, isScrap } = await response.json();
  if (!result) throw new Error(`스크랩 요청 실패 (${response.status})`);

  return isScrap;
}

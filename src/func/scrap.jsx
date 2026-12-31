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

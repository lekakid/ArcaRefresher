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

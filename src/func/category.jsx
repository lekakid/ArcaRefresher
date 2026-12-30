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

import { unsafeWindow } from '$';

import { useShortKey } from 'core/ShortKey/hooks';

import info from './info';

// 게시물 화면 아래 목록의 게시물 링크
const ARTICLE_LINKS =
  '.article-view a.vrow:not(.notice):not(.filtered), .article-view div.vrow:not(.filtered) a.hybrid-title';

function write() {
  document.querySelector('.btn-arca-article-write')?.click();
}

// step은 이전이면 -1, 다음이면 1
function moveCategory(step) {
  const categoryUrlList = [
    ...document.querySelectorAll('.board-category .item a'),
  ].map((e) => e.href);
  const currentCategory = document.querySelector(
    '.board-category .item a.active',
  ).href;

  const targetIndex =
    (categoryUrlList.length + categoryUrlList.indexOf(currentCategory) + step) %
    categoryUrlList.length;
  window.location.href = categoryUrlList[targetIndex];
}

// step은 이전이면 -1, 다음이면 1
function moveArticle(step) {
  const token = window.location.pathname.split('/');
  if (token.length > 3) {
    // 게시물 뷰
    const articleList = [...document.querySelectorAll(ARTICLE_LINKS)];
    // 이전 게시물은 뒤에서부터 찾는다.
    if (step < 0) articleList.reverse();

    // 조회중인 게시물 검색
    const index = articleList.findIndex((article) =>
      article.closest('.active'),
    );

    // 그 다음 게시물
    const target = index < 0 ? undefined : articleList[index + 1];
    if (target) {
      unsafeWindow.location = target.href;
      return;
    }
  }
  const currentPage = document.querySelector(
    '.article-list~.pagination-wrapper .active',
  );
  const sibling =
    step < 0
      ? currentPage.previousElementSibling
      : currentPage.nextElementSibling;
  sibling?.querySelector('a').click();
}

const prevCategory = () => moveCategory(-1);
const nextCategory = () => moveCategory(1);
const prev = () => moveArticle(-1);
const next = () => moveArticle(1);

function goBoard() {
  const url = new URL(window.location.href);
  const pathToken = url.pathname.split('/');

  // 게시물 조회 직전으로 이동
  if (pathToken[3]) {
    // 댓글의 경우 게시물 id 뒤에 댓글 id가 추가로 붙음
    const pathname = pathToken.slice(0, 3).join('/');
    url.pathname = pathname;
    url.hash = '';
    window.location.href = url;
    return;
  }

  // 게시판 첫페이지로
  if (parseInt(url.searchParams.get('p'), 10) > 1) {
    url.searchParams.delete('p');
    window.location.href = url;
    return;
  }

  const keys = [...url.searchParams.keys()];

  // 검색 조건 해제
  if (keys.length > 1) {
    url.search = new URLSearchParams(
      url.searchParams.get('mode') === 'best' ? 'mode=best' : '',
    );
    window.location.href = url;
  }
}

function goBest() {
  const url = new URL(window.location.href);
  const search = new URLSearchParams();

  if (url.searchParams.has('category')) {
    const category = url.searchParams.get('category');
    search.set('category', category);
  }
  if (url.searchParams.get('mode') !== 'best') {
    search.set('mode', 'best');
  }

  url.search = search;
  window.location.href = url;
}

export default function BoardShortKey() {
  useShortKey(info.id, 'write', write);
  useShortKey(info.id, 'prevCategory', prevCategory);
  useShortKey(info.id, 'nextCategory', nextCategory);
  useShortKey(info.id, 'prev', prev);
  useShortKey(info.id, 'next', next);
  useShortKey(info.id, 'goBoard', goBoard);
  useShortKey(info.id, 'goBest', goBest);

  return null;
}

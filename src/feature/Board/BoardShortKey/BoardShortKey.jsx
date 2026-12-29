import { unsafeWindow } from '$';

import { useShortKey } from 'core/ShortKey/hooks';

import info from './info';

function write() {
  document.querySelector('.btn-arca-article-write')?.click();
}

function prevCategory() {
  const categoryUrlList = [
    ...document.querySelectorAll('.board-category .item a'),
  ].map((e) => e.href);
  const currentCategory = document.querySelector(
    '.board-category .item a.active',
  ).href;

  const targeIndex =
    (categoryUrlList.length + categoryUrlList.indexOf(currentCategory) - 1) %
    categoryUrlList.length;
  window.location.href = categoryUrlList[targeIndex];
}

function nextCategory() {
  const categoryUrlList = [
    ...document.querySelectorAll('.board-category .item a'),
  ].map((e) => e.href);
  const currentCategory = document.querySelector(
    '.board-category .item a.active',
  ).href;

  const targeIndex =
    (categoryUrlList.indexOf(currentCategory) + 1) % categoryUrlList.length;
  window.location.href = categoryUrlList[targeIndex];
}

function prev() {
  const token = window.location.pathname.split('/');
  if (token.length > 3) {
    // 게시물 뷰
    const articleList = [
      ...document.querySelectorAll(
        '.article-view a.vrow:not(.notice):not(.filtered), .article-view div.vrow:not(.filtered) a.hybrid-title',
      ),
    ];

    // 조회중인 게시물 검색
    while (articleList.length > 0) {
      const article = articleList.pop();
      if (article.closest('.active')) {
        break;
      }
    }

    // 그 다음 게시물
    if (articleList.length > 0) {
      const article = articleList.pop();
      unsafeWindow.location = article.href;
      return;
    }
  }
  const currentPage = document.querySelector(
    '.article-list~.pagination-wrapper .active',
  );
  currentPage.previousElementSibling?.querySelector('a').click();
}

function next() {
  const token = window.location.pathname.split('/');
  if (token.length > 3) {
    // 게시물 뷰
    const articleList = [
      ...document.querySelectorAll(
        '.article-view a.vrow:not(.notice):not(.filtered), .article-view div.vrow:not(.filtered) a.hybrid-title',
      ),
    ].reverse();

    // 조회중인 게시물 검색
    while (articleList.length > 0) {
      const article = articleList.pop();
      if (article.closest('.active')) {
        break;
      }
    }

    // 그 다음 게시물
    if (articleList.length > 0) {
      const article = articleList.pop();
      unsafeWindow.location = article.href;
      return;
    }
  }
  const currentPage = document.querySelector(
    '.article-list~.pagination-wrapper .active',
  );
  currentPage.nextElementSibling?.querySelector('a').click();
}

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

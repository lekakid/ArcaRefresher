import { unsafeWindow } from '$';
import { BOARD_NOTICES, BOARD_ITEMS } from 'constants/selector';
import { getDocument, releaseDocument } from 'func/dom';

export async function getNewArticle() {
  try {
    const response = await fetch(window.location.href);
    if (!response.ok) throw new Error('[AutoRefresher] 연결 거부');

    const refreshedDocument = getDocument(await response.text());
    const notices = [...refreshedDocument.querySelectorAll(BOARD_NOTICES)];
    const articles = [...refreshedDocument.querySelectorAll(BOARD_ITEMS)];
    [...notices, ...articles].forEach((row) => row.remove());
    releaseDocument(refreshedDocument);

    return { notices, articles };
  } catch (error) {
    console.error(error);
    return null;
  }
}

export function updateBoard(board, newArticles, animationClass) {
  const tableHead = board.querySelector('.head');
  const noticeUnfoldBtn = board.querySelector('.notice-unfilter');

  // 새 일반 게시물 확인 및 애니메이션 처리
  const getPathname = (a) => a.pathname || a.querySelector('a.title').pathname;
  const oldPathnames = [...board.querySelectorAll(BOARD_ITEMS)].map(
    getPathname,
  );
  newArticles.articles.forEach((n) => {
    if (!oldPathnames.includes(getPathname(n))) {
      n.classList.add(animationClass);
    }
  });

  // 아래에 기존 글이 있는 처음 보는 글만 새 게시물로 센다. 글이 삭제되어
  // 2페이지에서 목록 끝으로 올라온 글은 제외된다. 기존 글이 없으면 전부 새 글
  let newCount = 0;
  let unseenBelow = 0; // 목록 끝에 이어진 처음 보는 글 수
  let hasOld = false;
  [...newArticles.articles].reverse().forEach((n) => {
    if (oldPathnames.includes(getPathname(n))) hasOld = true;
    else if (hasOld) newCount += 1;
    else unseenBelow += 1;
  });
  if (!hasOld) newCount = unseenBelow;

  // 게시물 이미지 미리보기 lazy load 해제
  newArticles.articles.forEach((a) => {
    const lazyWrapper = a.querySelector('noscript');
    lazyWrapper?.replaceWith(lazyWrapper.firstElementChild);
  });

  // 리스트 재구성 후 새로고침
  const updatedChildList = [
    tableHead,
    ...newArticles.notices,
    ...(noticeUnfoldBtn ? [noticeUnfoldBtn] : []),
    ...newArticles.articles,
  ];
  board.replaceChildren(...updatedChildList);

  unsafeWindow.applyLocalTimeFix?.();

  return newCount;
}

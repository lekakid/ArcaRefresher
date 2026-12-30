import { COMMENT_INPUT } from 'constants/selector';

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

import { useLayoutEffect, useState } from 'react';
import DeleteIcon from '@mui/icons-material/Delete';

import { PillButton } from 'components';
import CommentTitleSlot from 'components/CommentTitleSlot';
import { EVENT_COMMENT_REFRESH } from 'constants/event';
import { COMMENT_DELETED_ITEMS, COMMENT_LOADED } from 'constants/selector';
import { useLoadChecker } from 'core/LoadChecker';

const SHOW_CLASS = 'ar-show-deleted-comment';

// React 렌더링 전에 숨긴다. 켜면 사이트나 뮤트의 .filtered 숨김보다 우선한다.
const shown = `html.${SHOW_CLASS} ${COMMENT_DELETED_ITEMS}`;
const css = `
${COMMENT_DELETED_ITEMS} { display: none !important; }
${shown} { display: block !important; }
${shown} .info-row .user-info a,
${shown} .message,
${shown} .message .text pre { color: var(--color-text-muted) !important; }
`;

// 모듈 평가 중 예외는 유저스크립트 전체를 멈춘다.
try {
  const style = document.createElement('style');
  style.textContent = css;
  document.head.append(style);
} catch (error) {
  console.warn('[DeletedComment] 삭제된 댓글을 숨기지 못했습니다.', error);
}

function DeletedComment() {
  const commentLoaded = useLoadChecker(COMMENT_LOADED);
  const [count, setCount] = useState(0);
  const [show, setShow] = useState(false);

  useLayoutEffect(() => {
    if (!commentLoaded) return undefined;

    const countDeleted = () =>
      setCount(document.querySelectorAll(COMMENT_DELETED_ITEMS).length);

    countDeleted();
    window.addEventListener(EVENT_COMMENT_REFRESH, countDeleted);
    return () =>
      window.removeEventListener(EVENT_COMMENT_REFRESH, countDeleted);
  }, [commentLoaded]);

  useLayoutEffect(() => {
    document.documentElement.classList.toggle(SHOW_CLASS, show);
  }, [show]);

  if (count === 0) return null;

  return (
    <CommentTitleSlot>
      <PillButton
        icon={<DeleteIcon />}
        label="삭제됨"
        count={count}
        active={show}
        sx={{ order: 1 }}
        aria-label={`삭제된 댓글 ${count}개`}
        aria-pressed={show}
        onClick={() => setShow((prev) => !prev)}
      />
    </CommentTitleSlot>
  );
}

export default DeletedComment;

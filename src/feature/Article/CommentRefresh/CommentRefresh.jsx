import { unsafeWindow } from '$';
import { useCallback, useEffect, useRef, useState } from 'react';
import { GlobalStyles, IconButton, Portal } from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';

import {
  ARTICLE_COMMENT_COUNT,
  COMMENT_TITLE,
  COMMENT_TITLE_COUNT,
  COMMENT_SUBTITLE,
  COMMENT_INNER,
  COMMENT_LOADED,
  COMMENT,
} from 'constants/selector';
import { EVENT_COMMENT_REFRESH } from 'constants/event';
import { useLoadChecker } from 'core/LoadChecker';
import { getDocument, releaseDocument } from 'func/dom';

const commentRefreshStyles = (
  <GlobalStyles
    styles={{
      '.reply-form__user-info': {
        alignItems: 'center',
      },
    }}
  />
);

// 댓글은 페이지로 나뉘어 오므로 세지 않고 서버가 적어 준 전체 댓글 수를 옮긴다.
function updateCommentCount(source) {
  [COMMENT_TITLE_COUNT, ARTICLE_COMMENT_COUNT].forEach((selector) => {
    const current = document.querySelector(selector);
    const latest = source.querySelector(selector);
    if (current && latest) current.textContent = latest.textContent;
  });
}

function CommentRefresh() {
  const commentLoaded = useLoadChecker(COMMENT_LOADED);

  const [title, setTitle] = useState({
    top: undefined,
    bottom: undefined,
  });
  const comment = useRef(undefined);

  // 초기화
  useEffect(() => {
    if (!commentLoaded) return;
    const commentEl = document.querySelector(COMMENT);
    if (!commentEl) return;

    comment.current = document.querySelector(COMMENT_INNER);
    const observer = new MutationObserver(() => {
      if (comment.current?.parentElement) return;

      comment.current = document.querySelector(COMMENT_INNER);
      window.dispatchEvent(new Event(EVENT_COMMENT_REFRESH));
    });
    observer.observe(commentEl, {
      childList: true,
      subtree: true,
    });

    const top = document.createElement('span');
    const bottom = document.createElement('span');
    document.querySelector(COMMENT_TITLE)?.append(top);
    document.querySelector(COMMENT_SUBTITLE)?.prepend(bottom);

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTitle({ top, bottom });
  }, [commentLoaded]);

  const handleClick = useCallback(async () => {
    const response = await fetch(window.location.href);
    if (!response.ok) {
      console.warn('[CommentRefresh] 네트워크 오류');
      return;
    }

    const text = await response.text();
    const resultDocument = getDocument(text);
    const newComments = resultDocument.querySelector(COMMENT_INNER);
    newComments?.remove();
    releaseDocument(resultDocument);
    if (!newComments) return;

    updateCommentCount(resultDocument);
    comment.current.replaceWith(newComments);
    comment.current = newComments;
    unsafeWindow.applyLocalTimeFix?.();
    window.dispatchEvent(new Event(EVENT_COMMENT_REFRESH));
  }, []);

  return (
    <>
      {commentRefreshStyles}
      {title.top && (
        <Portal container={title.top}>
          <IconButton
            size="small"
            sx={{ color: 'var(--color-text-muted)' }}
            onClick={handleClick}
          >
            <RefreshIcon />
          </IconButton>
        </Portal>
      )}
      {title.bottom && (
        <Portal container={title.bottom}>
          <IconButton
            size="small"
            sx={{ color: 'var(--color-text-muted)' }}
            onClick={handleClick}
          >
            <RefreshIcon />
          </IconButton>
        </Portal>
      )}
    </>
  );
}

export default CommentRefresh;

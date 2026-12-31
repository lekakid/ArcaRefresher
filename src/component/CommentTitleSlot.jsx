import { useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import PropTypes from 'prop-types';
import { GlobalStyles } from '@mui/material';

import { EVENT_COMMENT_REFRESH } from 'constants/event';
import { COMMENT_LOADED, COMMENT_TITLE_ROWS } from 'constants/selector';
import { useLoadChecker } from 'core/LoadChecker';

const SLOT_CLASS = 'ar-comment-title-slot';

const slotStyles = (
  <GlobalStyles
    styles={{
      [`.${SLOT_CLASS}`]: {
        float: 'right',
        display: 'flex',
        alignItems: 'center',
        gap: '4px',
        // 사이트 버튼의 높이에 맞춰 세로 가운데를 맞춘다.
        height: 29,
        marginRight: 4,
      },
      [`.${SLOT_CLASS}:empty`]: { display: 'none' },
    }}
  />
);

// 여러 기능이 함께 쓰므로 이미 있으면 그대로 쓰고 지우지 않는다.
function getSlot(row) {
  const found = row.querySelector(`:scope > .${SLOT_CLASS}`);
  if (found) return found;

  const slot = document.createElement('span');
  slot.className = SLOT_CLASS;
  const button = [...row.querySelectorAll(':scope > .float-end')].pop();
  if (button) button.after(slot);
  else row.append(slot);
  return slot;
}

/**
 * 댓글 제목 줄(관리자의 선택 모드 줄 포함) 오른쪽에 children을 그립니다.
 * 기능끼리의 순서는 children의 CSS order로 정합니다.
 */
function CommentTitleSlot({ children }) {
  const commentLoaded = useLoadChecker(COMMENT_LOADED);
  const [slots, setSlots] = useState([]);

  useLayoutEffect(() => {
    if (!commentLoaded) return undefined;

    const attach = () =>
      setSlots([...document.querySelectorAll(COMMENT_TITLE_ROWS)].map(getSlot));

    attach();
    window.addEventListener(EVENT_COMMENT_REFRESH, attach);
    return () => window.removeEventListener(EVENT_COMMENT_REFRESH, attach);
  }, [commentLoaded]);

  return (
    <>
      {slotStyles}
      {slots.map((slot, index) => createPortal(children, slot, index))}
    </>
  );
}

CommentTitleSlot.propTypes = {
  children: PropTypes.node,
};

export default CommentTitleSlot;

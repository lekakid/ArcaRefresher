import { useLayoutEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { GlobalStyles } from '@mui/material';

import { useLoadChecker } from 'core/LoadChecker';
import { EVENT_COMMENT_REFRESH } from 'constants/event';
import {
  COMMENT_INNER,
  COMMENT_ITEMS,
  COMMENT_WRAPPERS,
  COMMENT_LOADED,
} from 'constants/selector';

import CountChip from './CountChip';
import { filterSelector } from '../selector';
import { muteComments, removeEarlyCommentStyle } from '../func';
import info from '../info';

const commentMuteStyles = (
  <GlobalStyles
    styles={{
      '.body #comment': {
        // 아카라이브 고유 뮤트 메뉴 숨김
        '& .frontend-header': {
          display: 'none',
        },
        '& div.list-area': {
          // 임시 해제 시 흐릿하게
          '& .muted, & .filtered': {
            '& .info-row .user-info a': {
              color: 'var(--color-text-muted) !important',
            },
            '& .message': {
              '& img, & video': {
                opacity: '.5',
              },
              '& .text pre': {
                color: 'var(--color-text-muted) !important',
              },
              color: 'var(--color-text-muted) !important',
            },
          },
          // 필터링
          '& .filtered': {
            display: 'none',
          },
          '&.show-filtered .filtered': {
            display: 'block',
          },
          '&.show-filtered-keyword .filtered-keyword': {
            display: 'block',
          },
          '&.show-filtered-user .filtered-user': {
            display: 'block',
          },
          '&.show-filtered-emoticon .filtered-emoticon': {
            display: 'block',
          },
          // 뮤트
          '&:not(.show-filtered)': {
            '&:not(.show-filtered-keyword) .muted-keyword': {
              '& .message > *:not(.btn-more)': {
                display: 'none',
              },
              '&.comment-wrapper .message:after, &.comment-item .message:after':
                {
                  content: '"[키워드 뮤트]"',
                },
              '&.comment-wrapper .comment-wrapper .message:after': {
                content: '"[답글 뮤트]"',
              },
            },
            '&:not(.show-filtered-user) .muted-user': {
              '& .message > *:not(.btn-more)': {
                display: 'none',
              },
              '&.comment-wrapper .message:after, &.comment-item .message:after':
                {
                  content: '"[이용자 뮤트]"',
                },
              '&.comment-wrapper .comment-wrapper .message:after': {
                content: '"[답글 뮤트]"',
              },
            },
            '&:not(.show-filtered-emoticon) .muted-emoticon': {
              '& .message > *:not(.btn-more)': {
                display: 'none',
              },
              '&.comment-wrapper .message:after, &.comment-item .message:after':
                {
                  content: '"[아카콘 뮤트]"',
                },
              '&.comment-wrapper .comment-wrapper .message:after': {
                content: '"[답글 뮤트]"',
              },
            },
          },
        },
      },
    }}
  />
);

function CommentMuter() {
  const commentLoaded = useLoadChecker(COMMENT_LOADED);

  const filter = useSelector(filterSelector);
  const { hideMutedMark, muteIncludeReply, muteAllEmot } = useSelector(
    (state) => state[info.id].storage,
  );
  const [controlTarget, setControlTarget] = useState(undefined);
  const [count, setCount] = useState(undefined);

  // 댓글 창 로드 검사. 새로고침하면 대상이 바뀐다.
  useLayoutEffect(() => {
    if (!commentLoaded) return undefined;

    const changeTarget = () => {
      const commentElement = document.querySelector(COMMENT_INNER);
      if (commentElement) setControlTarget(commentElement);
    };

    changeTarget();
    window.addEventListener(EVENT_COMMENT_REFRESH, changeTarget);
    return () =>
      window.removeEventListener(EVENT_COMMENT_REFRESH, changeTarget);
  }, [commentLoaded]);

  // 뮤트 처리
  useLayoutEffect(() => {
    if (!controlTarget) return undefined;

    const muteComment = () => {
      setCount(
        muteComments([...document.querySelectorAll(COMMENT_WRAPPERS)], {
          filter,
          hideMutedMark,
          muteIncludeReply,
          muteAllEmot,
        }),
      );
    };

    muteComment();
    removeEarlyCommentStyle();
    window.addEventListener('load', muteComment);
    window.addEventListener(EVENT_COMMENT_REFRESH, muteComment);

    return () => {
      [
        ...document.querySelectorAll(
          muteIncludeReply ? COMMENT_WRAPPERS : COMMENT_ITEMS,
        ),
      ].forEach((comment) => {
        [...comment.classList].forEach((c) => {
          if (c.includes('filtered') || c.includes('muted')) {
            comment.classList.remove(c);
          }
        });
      });

      window.removeEventListener('load', muteComment);
      window.removeEventListener(EVENT_COMMENT_REFRESH, muteComment);
    };
  }, [controlTarget, filter, hideMutedMark, muteAllEmot, muteIncludeReply]);

  if (!controlTarget) return null;
  return (
    <>
      {commentMuteStyles}
      <CountChip type="comment" controlTarget={controlTarget} count={count} />
    </>
  );
}

export default CommentMuter;

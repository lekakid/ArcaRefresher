import { serializeText } from 'func/dom';
import { ArcaUser } from 'func/user';

import { isMutedEmoticon, readEmoticon } from './emoticon';
import filterContent from './filterContent';

/**
 * 댓글을 뮤트 처리하고 항목별 개수를 반환합니다.
 */
export default function muteComments(
  wrappers,
  { filter, hideMutedMark, muteIncludeReply, muteAllEmot },
) {
  const commentInfos = wrappers
    .filter((wrapper) => {
      // 삭제된 댓글은 뮤트 대상이 아니다. 답글은 자기 wrapper로 판정한다.
      const item = wrapper.querySelector('.comment-item');
      return item && !item.classList.contains('deleted');
    })
    .map((wrapper) => {
      const item = wrapper.querySelector('.comment-item');
      const element = muteIncludeReply ? wrapper : item;
      const user = new ArcaUser(wrapper.querySelector('.user-info')).toUID();
      const content = serializeText(wrapper.querySelector('.message pre'));
      const emoticon = [...item.querySelectorAll('.message .emoticon')].some(
        (i) => muteAllEmot || isMutedEmoticon(readEmoticon(i), filter.emoticon),
      );

      return {
        element,
        user,
        content,
        emoticon,
      };
    });

  const filteredList = filterContent(commentInfos, filter);
  return Object.fromEntries(
    Object.entries(filteredList).map(([key, value]) => {
      if (key !== 'all') {
        value.forEach((e) => {
          if (hideMutedMark) {
            e.classList.add('filtered');
            e.classList.add(`filtered-${key}`);
          } else {
            e.classList.add('muted');
            e.classList.add(`muted-${key}`);
          }
        });
      }

      return [key, value.length];
    }),
  );
}

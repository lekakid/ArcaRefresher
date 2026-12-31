import { getSlug } from 'core/ChannelName/parse';
import { serializeText } from 'func/dom';
import { ArcaUser } from 'func/user';

import filterContent from './filterContent';
import trimEmotURL from './trimEmotURL';

export const GLOBAL_CHANNELS = ['live', 'headline', 'replay', 'breaking'];
export const BOARD_PREVIEWS = '.vrow-preview noscript, .vrow-preview img';

// 모음 게시판 행의 첫 배지에서 채널을 읽는다. 종합 속보는 링크가 아니라 이름만 있다.
function readRowChannel(row) {
  const badge = row.querySelector('.badge');
  if (!badge) return undefined;

  return {
    slug: badge.matches('a') ? getSlug(badge) : null,
    name: badge.textContent,
  };
}

export function markPreviews(previews, emoticonUrls) {
  previews.forEach((e) => {
    try {
      const url = e.matches('img')
        ? trimEmotURL(e.src)
        : trimEmotURL(
            e.textContent.match(
              /(\/\/.+)&amp;key=[A-Za-z0-9-_]{22}(&amp;type=list)?/g,
            )[0],
          );

      if (emoticonUrls[url]) {
        e.parentNode.classList.add('filtered-emoticon');
      }
    } catch (_) {
      console.warn(
        '[Mute] 처리가 안되는 게시물 미리보기\n',
        e.matches('img')
          ? `IMG: ${e.src.trim()}`
          : `NOSCRIPT: ${e.textContent.trim()}`,
      );
    }
  });
}

export function markClosedDeals(rows) {
  rows.forEach((a) =>
    a.classList.toggle('ar-closed', !!a.querySelector('.deal-close')),
  );
}

/**
 * 게시물 행을 뮤트 처리하고 항목별 개수를 반환합니다.
 */
export function muteRows(rows, { filter, name2IdMap, isGlobal, channelNames }) {
  const articleInfos = rows
    .filter((article) => !article.href?.includes('#c_'))
    .map((article) => {
      [...article.classList].forEach((c) => {
        if (c.includes('filtered')) {
          article.classList.toggle(c, false);
        }
      });
      return {
        element: article,
        user: new ArcaUser(article.querySelector('.user-info')).toUID(),
        content: serializeText(article.querySelector('.title')) || '',
        channel: isGlobal ? readRowChannel(article) : undefined,
        category: !isGlobal
          ? name2IdMap[article.querySelector('.badge')?.textContent] ||
            '글머리없음'
          : undefined,
      };
    });

  const filteredList = filterContent(articleInfos, filter, channelNames);
  return Object.fromEntries(
    Object.entries(filteredList).map(([key, value]) => {
      if (key !== 'all') {
        value.forEach((e) => {
          if (key !== 'preview') e.classList.add('filtered');
          e.classList.add(`filtered-${key}`);
        });
      }

      return [key, value.length];
    }),
  );
}

import { useLayoutEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { GlobalStyles } from '@mui/material';

import {
  BOARD,
  BOARD_IN_ARTICLE,
  BOARD_ITEMS,
  BOARD_USER_AD,
} from 'constants/selector';
import { EVENT_BOARD_REFRESH } from 'constants/event';
import { useChannelNames } from 'core/ChannelName';
import { getSlug } from 'core/ChannelName/parse';
import { useContent } from 'core/ContentCollector';
import { ArcaUser } from 'func/user';
import { serializeText } from 'func/emoji';

import CountBar from './CountBar';
import { filterContent, matchChannel, trimEmotURL } from '../func';
import { filterSelector } from '../selector';
import info from '../info';

const globalChannel = ['live', 'headline', 'replay', 'breaking'];
const EMPTY_NAMES = {};

// 모음 게시판 행의 첫 배지에서 채널을 읽는다. 종합 속보는 링크가 아니라 이름만 있다.
function readRowChannel(row) {
  const badge = row.querySelector('.badge');
  if (!badge) return undefined;

  return {
    slug: badge.matches('a') ? getSlug(badge) : null,
    name: badge.textContent,
  };
}

const boardMuteStyles = (
  <GlobalStyles
    styles={{
      '.body .article-list': {
        '& .ARMute-board:empty+.list-table': {
          borderTop: '0 !important',
        },
        '& .list-table+.ARMute-board': {
          borderBottom: '1px solid var(--color-bd-outer)',
        },
        '& .frontend-header': {
          display: 'none !important',
        },
        '& .filtered': {
          backgroundColor: 'var(--color-bg-focus)',
        },
        '& .list-table.show-filtered-category .filtered-category': {
          display: 'flex !important',
        },
        '& .list-table.show-filtered-channel .filtered-channel': {
          display: 'flex !important',
        },
        '& .filtered-preview .vrow-preview': {
          display: 'none !important',
        },
        '& .filtered-emoticon': {
          display: 'none !important',
        },
      },
      '.hide-user-ad .notice-service:first-of-type': {
        display: 'none !important',
      },
      '.hide-service-notice .notice-service:not(:first-of-type)': {
        display: 'none !important',
      },
      '.hide-no-permission .vrow[href$="#c_"]': {
        display: 'none !important',
      },
      '.hide-closed-deal .vrow.ar-closed': {
        display: 'none !important',
      },
    }}
  />
);

function BoardMuter() {
  const dispatch = useDispatch();
  const { channel, category } = useContent();

  const filter = useSelector((state) => filterSelector(state, channel.id));
  const channelNames = useChannelNames();
  const isGlobal = globalChannel.includes(channel.id);
  // 모음 게시판이 아니면 이름표가 바뀌어도 행을 다시 처리하지 않는다.
  const rowNames = isGlobal ? channelNames : EMPTY_NAMES;
  const {
    boardBarPos,
    hideCountBar,
    hideUserAd,
    hideServiceNotice,
    hideNoPermission,
    hideClosedDeal,
  } = useSelector((state) => state[info.id].storage);

  const [controlTarget, setControlTarget] = useState(undefined);
  const [countBarContainer, setCountBarContainer] = useState(undefined);
  const [count, setCount] = useState(undefined);

  // 컨테이너 생성
  useLayoutEffect(() => {
    if (!category) return;

    const boardElement = document.querySelector(
      `${BOARD}, ${BOARD_IN_ARTICLE}`,
    );
    if (!boardElement) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setControlTarget(boardElement);

    const containerElement = document.createElement('div');
    containerElement.classList.add('ARMute-board');
    setCountBarContainer(containerElement);
  }, [dispatch, category]);

  useLayoutEffect(() => {
    if (!controlTarget) return;

    controlTarget.insertAdjacentElement(boardBarPos, countBarContainer);
    // eslint-disable-next-line react-hooks/immutability
    controlTarget.style.marginBottom = boardBarPos === 'afterend' ? '0' : '';
  }, [count?.all, controlTarget, countBarContainer, boardBarPos]);

  // 유저, 키워드, 카테고리, 채널 뮤트처리
  useLayoutEffect(() => {
    if (!controlTarget) return undefined;

    const markRows = () => {
      controlTarget
        .querySelectorAll('.filtered-emoticon')
        .forEach((e) => e.classList.remove('filtered-emoticon'));
      controlTarget
        .querySelectorAll('.vrow-preview noscript, .vrow-preview img')
        .forEach((e) => {
          try {
            const url = e.matches('img')
              ? trimEmotURL(e.src)
              : trimEmotURL(
                  e.textContent.match(
                    /(\/\/.+)&amp;key=[A-Za-z0-9-_]{22}(&amp;type=list)?/g,
                  )[0],
                );

            if (filter.emoticon.url[url]) {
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

      controlTarget
        .querySelectorAll(BOARD_ITEMS)
        .forEach((a) =>
          a.classList.toggle('ar-closed', !!a.querySelector('.deal-close')),
        );
    };

    const muteArticle = () => {
      markRows();

      const articles = [...controlTarget.querySelectorAll(BOARD_ITEMS)];
      const articleInfos = articles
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
              ? category.name2IdMap[
                  article.querySelector('.badge')?.textContent
                ] || '글머리없음'
              : undefined,
          };
        });

      const filteredList = filterContent(articleInfos, filter, rowNames);
      const result = Object.fromEntries(
        Object.entries(filteredList)
          .map(([key, value]) => {
            if (key !== 'all') {
              value.forEach((e) => {
                if (key !== 'preview') e.classList.add('filtered');
                e.classList.add(`filtered-${key}`);
              });
            }

            return [key, value.length];
          })
          .filter((a) => a),
      );
      setCount(result);
    };

    if (document.readyState === 'complete') muteArticle();
    else markRows();
    window.addEventListener('load', muteArticle);
    window.addEventListener(EVENT_BOARD_REFRESH, muteArticle);

    return () => {
      window.removeEventListener('load', muteArticle);
      window.removeEventListener(EVENT_BOARD_REFRESH, muteArticle);
    };
  }, [channel, category, filter, controlTarget, isGlobal, rowNames]);

  // 이용자 광고
  useLayoutEffect(() => {
    if (!category) return undefined;

    const muteUserAd = () => {
      const adUrl = document.querySelector(BOARD_USER_AD)?.href;
      if (!adUrl) return;

      const slug = adUrl.match(/arca.live\/b\/([a-z0-9]+)(.+)?$/)?.[1];

      const channelfilter = new RegExp(filter.channel.join('|') || '(?!)');

      const hidden =
        hideUserAd || matchChannel(channelfilter, { slug }, channelNames);
      document.documentElement.classList.toggle('hide-user-ad', hidden);
    };

    if (document.readyState === 'complete') muteUserAd();
    window.addEventListener('load', muteUserAd);
    window.addEventListener(EVENT_BOARD_REFRESH, muteUserAd);

    return () => {
      window.removeEventListener('load', muteUserAd);
      window.removeEventListener(EVENT_BOARD_REFRESH, muteUserAd);
    };
  }, [category, filter.channel, hideUserAd, channelNames]);

  // 서비스 공지사항
  useLayoutEffect(() => {
    document.documentElement.classList.toggle(
      'hide-service-notice',
      hideServiceNotice,
    );
  }, [hideServiceNotice]);

  // (권한 없음) 게시물
  useLayoutEffect(() => {
    document.documentElement.classList.toggle(
      'hide-no-permission',
      hideNoPermission,
    );
  }, [hideNoPermission]);

  // [핫딜 채널] 식은딜 게시물
  useLayoutEffect(() => {
    document.documentElement.classList.toggle(
      'hide-closed-deal',
      hideClosedDeal,
    );
  }, [hideClosedDeal]);

  if (!countBarContainer) return null;
  return (
    <>
      {boardMuteStyles}
      <CountBar
        renderContainer={countBarContainer}
        controlTarget={controlTarget}
        hideMutedToggleBtn
        count={count}
        hide={hideCountBar}
      />
    </>
  );
}

export default BoardMuter;

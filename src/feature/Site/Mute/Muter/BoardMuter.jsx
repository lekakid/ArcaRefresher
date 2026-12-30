import { useLayoutEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { GlobalStyles } from '@mui/material';

import {
  BOARD,
  BOARD_IN_ARTICLE,
  BOARD_ITEMS,
  BOARD_LOADED,
  BOARD_USER_AD,
} from 'constants/selector';
import { EVENT_BOARD_REFRESH } from 'constants/event';
import { useChannelNames } from 'core/ChannelName';
import { getSlug } from 'core/ChannelName/parse';
import { useContent } from 'core/ContentCollector';
import { useLoadChecker } from 'core/LoadChecker';
import { ArcaUser } from 'func/user';
import { serializeText } from 'func/dom';

import CountBar from './CountBar';
import { filterContent, matchChannel, trimEmotURL } from '../func';
import { filterSelector } from '../selector';
import info from '../info';

const globalChannel = ['live', 'headline', 'replay', 'breaking'];
const EMPTY_NAMES = {};

const MUTED_AD_CLASS = 'ARMute-ad';
const SUPPORT_URL = 'https://www.buymeacoffee.com/kinglekakid';
// 다음 행이 있으면 광고 행을 끝까지 읽은 것이다. 광고가 없는 페이지는 게시판 로드로 끝낸다.
const USER_AD_LOADED = `${BOARD_USER_AD} + *, ${BOARD_LOADED}`;

// 모음 게시판 행의 첫 배지에서 채널을 읽는다. 종합 속보는 링크가 아니라 이름만 있다.
function readRowChannel(row) {
  const badge = row.querySelector('.badge');
  if (!badge) return undefined;

  return {
    slug: badge.matches('a') ? getSlug(badge) : null,
    name: badge.textContent,
  };
}

// 높이가 달라지면 목록이 밀리므로 광고 행을 복제해 내용만 바꾼다.
function createSupportRow(userAd) {
  const row = userAd.cloneNode(true);
  // 사이트가 id로 광고 문구를 찾아 움직인다.
  row.querySelectorAll('[id]').forEach((e) => {
    e.removeAttribute('id');
    e.removeAttribute('style');
  });
  row.classList.remove(MUTED_AD_CLASS);
  row.classList.add('ARMute-support');
  row.href = SUPPORT_URL;
  row.target = '_blank';
  row.rel = 'noopener noreferrer';

  const setText = (selector, text) => {
    const element = row.querySelector(selector);
    if (element) element.textContent = text;
  };
  setText('.col-id > *', '리프레셔');
  setText('.col-ad > *', '후원');
  setText('.col-title > *', '아카 리프레셔 개발을 후원해 주세요');

  return row;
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
      [`.hide-user-ad ${BOARD_USER_AD}, ${BOARD_USER_AD}.${MUTED_AD_CLASS}`]: {
        display: 'none !important',
      },
      '.hide-service-notice .notice-service:not(:has(.col-ad))': {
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
    hideMutedMark,
    hideUserAd,
    hideServiceNotice,
    hideNoPermission,
    hideClosedDeal,
  } = useSelector((state) => state[info.id].storage);

  const userAdLoaded = useLoadChecker(USER_AD_LOADED);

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

    // 숨김이어도 삭제된 항목 수는 표시하므로 컨테이너는 배치한다.
    const position = boardBarPos === 'none' ? 'beforebegin' : boardBarPos;
    controlTarget.insertAdjacentElement(position, countBarContainer);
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

  // 이용자 광고 전체 숨김
  useLayoutEffect(() => {
    document.documentElement.classList.toggle('hide-user-ad', hideUserAd);
  }, [hideUserAd]);

  // 채널 뮤트에 걸린 이용자 광고
  useLayoutEffect(() => {
    if (!userAdLoaded || hideUserAd) return undefined;

    const channelFilter = new RegExp(filter.channel.join('|') || '(?!)');
    let userAd;
    let supportRow;

    const restoreUserAd = () => {
      userAd?.classList.remove(MUTED_AD_CLASS);
      supportRow?.remove();
      userAd = undefined;
      supportRow = undefined;
    };

    const muteUserAd = () => {
      restoreUserAd();

      const element = document.querySelector(BOARD_USER_AD);
      const slug = element?.href?.match(/arca\.live\/b\/([a-z0-9]+)/)?.[1];
      if (!slug || !matchChannel(channelFilter, { slug }, channelNames)) return;

      userAd = element;
      userAd.classList.add(MUTED_AD_CLASS);
      if (hideMutedMark) return;

      supportRow = createSupportRow(userAd);
      userAd.after(supportRow);
    };

    muteUserAd();
    window.addEventListener(EVENT_BOARD_REFRESH, muteUserAd);

    return () => {
      window.removeEventListener(EVENT_BOARD_REFRESH, muteUserAd);
      restoreUserAd();
    };
  }, [userAdLoaded, filter.channel, hideUserAd, hideMutedMark, channelNames]);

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

  return (
    <>
      {boardMuteStyles}
      {countBarContainer && (
        <CountBar
          renderContainer={countBarContainer}
          controlTarget={controlTarget}
          hideMutedToggleBtn
          count={count}
          hide={boardBarPos === 'none'}
        />
      )}
    </>
  );
}

export default BoardMuter;

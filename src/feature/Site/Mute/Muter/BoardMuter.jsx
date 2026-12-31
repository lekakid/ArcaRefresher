import { useLayoutEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { GlobalStyles } from '@mui/material';

import {
  BOARD,
  BOARD_CATEGORY_WRAPPER,
  BOARD_IN_ARTICLE,
  BOARD_ITEMS,
  BOARD_LOADED,
  BOARD_USER_AD,
} from 'constants/selector';
import { EVENT_BOARD_REFRESH } from 'constants/event';
import { useChannelNames } from 'core/ChannelName';
import { useContent } from 'core/ContentCollector';
import { useLoadChecker } from 'core/LoadChecker';

import CountChip from './CountChip';
import {
  BOARD_PREVIEWS,
  GLOBAL_CHANNELS,
  boardHideStyles,
  clearUserAd,
  markClosedDeals,
  markPreviews,
  muteRows,
  muteUserAd,
} from '../func';
import { filterSelector } from '../selector';
import info from '../info';

const EMPTY_NAMES = {};
// 다음 행이 있으면 광고 행을 끝까지 읽은 것이다. 광고가 없는 페이지는 게시판 로드로 끝낸다.
const USER_AD_LOADED = `${BOARD_USER_AD} + *, ${BOARD_LOADED}`;

const boardMuteStyles = (
  <GlobalStyles
    styles={{
      '.body .article-list': {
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
      },
      // 뮤트 개수 칩. 목록을 밀지 않도록 글머리 탭 줄 위에 겹친다.
      '.ARMute-chip': {
        display: 'flex',
        justifyContent: 'flex-end',
        alignItems: 'center',
        '&:empty': { display: 'none' },
      },
      '.board-category-wrapper > .ARMute-chip': {
        position: 'absolute',
        top: 0,
        // 탭마다 그리는 아래 선(탭 줄 바닥에서 2px 위)을 칩 자리에도 잇는다.
        bottom: '2px',
        borderBottom: '1px solid var(--color-bd-outer)',
        right: 0,
        zIndex: 1,
        paddingLeft: '6px',
        backgroundColor: 'var(--color-bg-main)',
        // 탭과 칩 사이의 구분선
        '&::before': {
          content: '""',
          width: '1px',
          height: '16px',
          marginRight: '6px',
          backgroundColor: 'var(--color-bd-outer)',
        },
      },
      '.board-category-wrapper:has(> .ARMute-chip:not(:empty))': {
        position: 'relative',
        '& > .board-category': {
          paddingRight: 'var(--ar-mute-chip-width) !important',
        },
      },
      ...boardHideStyles,
    }}
  />
);

function BoardMuter() {
  const { channel, category } = useContent();

  const filter = useSelector((state) => filterSelector(state, channel.id));
  const channelNames = useChannelNames();
  const isGlobal = GLOBAL_CHANNELS.includes(channel.id);
  // 모음 게시판이 아니면 이름표가 바뀌어도 행을 다시 처리하지 않는다.
  const rowNames = isGlobal ? channelNames : EMPTY_NAMES;
  const {
    hideMutedMark,
    hideUserAd,
    hideServiceNotice,
    hideNoPermission,
    hideClosedDeal,
  } = useSelector((state) => state[info.id].storage);

  const userAdLoaded = useLoadChecker(USER_AD_LOADED);

  const [controlTarget, setControlTarget] = useState(undefined);
  const [chipContainer, setChipContainer] = useState(undefined);
  const [count, setCount] = useState(undefined);

  // 컨테이너 생성
  useLayoutEffect(() => {
    if (!category) return undefined;

    const boardElement = document.querySelector(
      `${BOARD}, ${BOARD_IN_ARTICLE}`,
    );
    if (!boardElement) return undefined;

    const container = document.createElement('div');
    container.classList.add('ARMute-chip');
    const wrapper = boardElement
      .closest('.article-list')
      ?.querySelector(BOARD_CATEGORY_WRAPPER);
    if (wrapper) wrapper.append(container);
    else boardElement.before(container);

    // 개수에 따라 칩 폭이 바뀌므로 탭 줄의 여백을 맞춘다.
    const observer = new ResizeObserver(() =>
      wrapper?.style.setProperty(
        '--ar-mute-chip-width',
        `${container.offsetWidth}px`,
      ),
    );
    observer.observe(container);

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setControlTarget(boardElement);
    setChipContainer(container);

    return () => {
      observer.disconnect();
      container.remove();
    };
  }, [category]);

  // 유저, 키워드, 카테고리, 채널 뮤트처리
  useLayoutEffect(() => {
    if (!controlTarget) return undefined;

    const muteArticle = () => {
      controlTarget
        .querySelectorAll('.filtered-emoticon')
        .forEach((e) => e.classList.remove('filtered-emoticon'));
      markPreviews(
        controlTarget.querySelectorAll(BOARD_PREVIEWS),
        filter.emoticon.url,
      );

      const articles = [...controlTarget.querySelectorAll(BOARD_ITEMS)];
      markClosedDeals(articles);
      setCount(
        muteRows(articles, {
          filter,
          name2IdMap: category.name2IdMap,
          isGlobal,
          channelNames: rowNames,
        }),
      );
    };

    muteArticle();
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

    const muteAd = () =>
      muteUserAd(document.querySelector(BOARD_USER_AD), {
        channel: filter.channel,
        channelNames,
        hideMutedMark,
      });

    muteAd();
    window.addEventListener(EVENT_BOARD_REFRESH, muteAd);

    return () => {
      window.removeEventListener(EVENT_BOARD_REFRESH, muteAd);
      clearUserAd();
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
      {chipContainer && (
        <CountChip
          type="board"
          container={chipContainer}
          controlTarget={controlTarget}
          count={count}
        />
      )}
    </>
  );
}

export default BoardMuter;

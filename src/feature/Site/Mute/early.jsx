/**
 * React 렌더링 전에, HTML이 파싱되는 대로 뮤트합니다.
 * 새로고침, 설정 변경, 뮤트 개수 표시는 Muter가 맡습니다.
 */
import store from 'store';
import {
  ARTICLE_EMOTICON,
  BOARD,
  BOARD_IN_ARTICLE,
  BOARD_ITEMS,
  BOARD_USER_AD,
  COMMENT_WRAPPERS,
  NAVIGATION_MENU,
} from 'constants/selector';
import channelNameInfo from 'core/ChannelName/info';
import contentInfo from 'core/ContentCollector/info';
import { getCategoryId } from 'func/category';

import {
  BOARD_PREVIEWS,
  EARLY_COMMENT_STYLE_ID,
  EARLY_EMOTICON_ATTR,
  GLOBAL_CHANNELS,
  MENU_ITEMS,
  SIDEBAR_LINKS,
  boardHideStyles,
  getEmoticonMuteName,
  markClosedDeals,
  markPreviews,
  muteComments,
  muteMenuItems,
  muteRows,
  muteSidebarLinks,
  muteUserAd,
} from './func';
import { filterSelector } from './selector';
import info from './info';

// 파싱 중인 요소는 내용이 덜 들어왔을 수 있다. 뒤에 다른 노드가 있으면 다 읽은 것이다.
// body 바로 아래는 스크립트가 끝에 붙인 요소일 수 있어 보지 않는다.
function isComplete(element) {
  if (document.readyState !== 'loading') return true;

  for (
    let node = element;
    node && node.parentNode !== document.body;
    node = node.parentNode
  ) {
    if (node.nextSibling) return true;
  }
  return false;
}

// 다 읽었고 아직 처리하지 않은 요소만 골라내는 함수를 만든다.
function createPicker() {
  const processed = new WeakSet();

  return (elements) =>
    [...elements].filter((element) => {
      if (processed.has(element) || !isComplete(element)) return false;
      processed.add(element);
      return true;
    });
}

const pickRows = createPicker();
const pickUserAd = createPicker();
const pickComments = createPicker();
const pickSidebarLinks = createPicker();
const pickMenuItems = createPicker();
const pickEmoticons = createPicker();

// ContentCollector와 같은 규칙. 게시판보다 먼저 파싱된다.
function readName2IdMap() {
  return Object.fromEntries(
    [...document.querySelectorAll('.board-category a')].map((element) => [
      element.href.includes('category=') ? element.textContent : '글머리없음',
      getCategoryId(element),
    ]),
  );
}

function muteBoard(state, filter) {
  const board = document.querySelector(`${BOARD}, ${BOARD_IN_ARTICLE}`);
  if (!board) return;

  // 글머리를 읽지 못하면 React도 게시판을 처리하지 않는다.
  const name2IdMap = readName2IdMap();
  if (Object.keys(name2IdMap).length === 0) return;

  const rows = pickRows(board.querySelectorAll('.vrow'));
  // 읽는 중인 마지막 행도 그대로 그려질 수 있어 먼저 판정하고, 다 읽으면 다시 판정한다.
  const lastRow = board.lastElementChild;
  const reading =
    lastRow && !isComplete(lastRow) && lastRow.matches(BOARD_ITEMS);

  markPreviews(
    rows.flatMap((row) => [...row.querySelectorAll(BOARD_PREVIEWS)]),
    filter.emoticon.url,
  );

  const items = rows.filter((row) => row.matches(BOARD_ITEMS));
  if (reading) items.push(lastRow);
  if (items.length === 0) return;

  markClosedDeals(items);
  muteRows(items, {
    filter,
    name2IdMap,
    isGlobal: GLOBAL_CHANNELS.includes(state[contentInfo.id].channel.id),
    channelNames: state[channelNameInfo.id].names,
  });
}

function mute() {
  const state = store.getState();
  const { storage } = state[info.id];
  const { names: channelNames } = state[channelNameInfo.id];
  const filter = filterSelector(state, state[contentInfo.id].channel.id);
  const { hideMutedMark, muteIncludeReply, muteAllEmot } = storage;

  muteBoard(state, filter);

  if (!storage.hideUserAd) {
    const [userAd] = pickUserAd(
      [document.querySelector(BOARD_USER_AD)].filter(Boolean),
    );
    if (userAd) {
      muteUserAd(userAd, {
        channel: filter.channel,
        channelNames,
        hideMutedMark,
      });
    }
  }

  const comments = pickComments(document.querySelectorAll(COMMENT_WRAPPERS));
  if (comments.length > 0) {
    muteComments(comments, {
      filter,
      hideMutedMark,
      muteIncludeReply,
      muteAllEmot,
    });
  }

  const links = pickSidebarLinks(document.querySelectorAll(SIDEBAR_LINKS));
  if (links.length > 0) {
    muteSidebarLinks(links, { keyword: storage.keyword, hideMutedMark });
  }

  const menu = document.querySelector(NAVIGATION_MENU);
  if (menu) {
    muteMenuItems(pickMenuItems(menu.querySelectorAll(MENU_ITEMS)), {
      channel: filter.channel,
      channelNames,
    });
  }

  pickEmoticons(document.querySelectorAll(ARTICLE_EMOTICON)).forEach((e) => {
    // 이미 React가 감싼 아카콘에 붙이면 뮤트를 풀어도 보이지 않는다.
    if (e.closest('.emoticon-wrapper')) return;

    const name = getEmoticonMuteName(e, {
      urls: filter.emoticon.url,
      muteAllEmot,
    });
    if (name) e.setAttribute(EARLY_EMOTICON_ATTR, '');
  });
}

function addStyle(css, id) {
  const style = document.createElement('style');
  if (id) style.id = id;
  style.textContent = css;
  document.head.append(style);
}

function start() {
  const { storage } = store.getState()[info.id];
  const root = document.documentElement;
  root.classList.toggle('hide-user-ad', storage.hideUserAd);
  root.classList.toggle('hide-service-notice', storage.hideServiceNotice);
  root.classList.toggle('hide-no-permission', storage.hideNoPermission);
  root.classList.toggle('hide-closed-deal', storage.hideClosedDeal);

  const hidden = [...Object.keys(boardHideStyles), `[${EARLY_EMOTICON_ATTR}]`];
  addStyle(`${hidden.join(',\n')} { display: none !important; }`);
  // 남아 있으면 잠시 보기가 막히므로 CommentMuter가 지운다.
  addStyle(
    `#comment .list-area .filtered,
#comment .list-area .muted .message > *:not(.btn-more) { display: none !important; }`,
    EARLY_COMMENT_STYLE_ID,
  );

  mute();
  if (document.readyState !== 'loading') return;

  // 화면을 그리기 전에 끝나도록 콜백에서 바로 처리한다.
  const observer = new MutationObserver(() => {
    try {
      mute();
    } catch (error) {
      observer.disconnect();
      console.warn('[Mute] 페이지를 읽는 중 뮤트하지 못했습니다.', error);
    }
  });
  observer.observe(document, { childList: true, subtree: true });

  document.addEventListener(
    'DOMContentLoaded',
    () => {
      observer.disconnect();
      try {
        mute();
      } catch (error) {
        console.warn('[Mute] 페이지를 읽는 중 뮤트하지 못했습니다.', error);
      }
    },
    { once: true },
  );
}

// 모듈 평가 중 예외는 유저스크립트 전체를 멈춘다. 사용자 정규식이 잘못됐을 수 있다.
try {
  start();
} catch (error) {
  console.warn('[Mute] 페이지를 읽는 중 뮤트하지 못했습니다.', error);
}

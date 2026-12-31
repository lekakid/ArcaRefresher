import { useLayoutEffect } from 'react';
import { useDispatch } from 'react-redux';

import {
  ARTICLE_AUTHOR,
  ARTICLE_INFO,
  ARTICLE_LOADED,
  ARTICLE_TITLE,
  ARTICLE_URL,
  BOARD_LOADED,
  CHANNEL_TITLE_LOADED,
  EMOTICON_AUTHOR,
  EMOTICON_INFO,
  EMOTICON_TITLE,
  NAVIGATION_LOADED,
} from 'constants/selector';
import { readCategories } from 'func/category';
import { serializeText } from 'func/dom';
import { ArcaUser } from 'func/user';

import { normalizeName } from 'core/ChannelName/parse';
import { useLoadChecker } from 'core/LoadChecker';
import { setArticle, setCategory, setChannelName, setUser } from './slice';

function ContentCollector() {
  const dispatch = useDispatch();

  const navLoaded = useLoadChecker(NAVIGATION_LOADED);
  const titleLoaded = useLoadChecker(CHANNEL_TITLE_LOADED);
  const boardLoaded = useLoadChecker(BOARD_LOADED);
  const articleLoaded = useLoadChecker(ARTICLE_LOADED);

  useLayoutEffect(() => {
    if (!navLoaded) return;

    try {
      const userElement = document.querySelector('nav .username > a');
      if (!userElement) {
        return;
      }
      const token = userElement.pathname.split('@')[1].split('/');
      let uniqueId = '';
      if (token.length > 1) {
        uniqueId = `#${token.pop()}`;
      }
      const nick = decodeURI(token.pop());
      dispatch(setUser({ id: `${nick}${uniqueId}` }));
    } catch (error) {
      console.warn(
        '[ContentCollector] 이용자 정보를 받아오지 못했습니다.',
        error,
      );
    }
  }, [dispatch, navLoaded]);

  useLayoutEffect(() => {
    if (!titleLoaded) return;

    try {
      const { channelName } = document.querySelector(
        '.board-title .title',
      ).dataset;
      const name = normalizeName(channelName);
      if (!name) throw new Error('채널 이름을 찾지 못했습니다.');

      dispatch(setChannelName(name));
    } catch (error) {
      console.warn(
        '[ContentCollector] 채널 정보를 받아오지 못했습니다.',
        error,
      );
    }
  }, [dispatch, titleLoaded]);

  useLayoutEffect(() => {
    if (!boardLoaded) return;

    try {
      const categories = readCategories();
      if (categories.length === 0)
        throw new Error('글머리 링크를 찾지 못했습니다.');

      dispatch(
        setCategory({
          id2NameMap: Object.fromEntries(
            categories.map(({ id, name }) => [id, name]),
          ),
          name2IdMap: Object.fromEntries(
            categories.map(({ id, name }) => [name, id]),
          ),
        }),
      );
    } catch (error) {
      console.warn(
        '[ContentCollector] 카테고리 목록을 얻어오지 못했습니다.',
        error,
      );
    }
  }, [dispatch, boardLoaded]);

  useLayoutEffect(() => {
    if (!articleLoaded) return;

    try {
      const titleElement = document.querySelector(
        `${ARTICLE_TITLE}, ${EMOTICON_TITLE}`,
      );
      const infoElement = document.querySelector(
        `${ARTICLE_INFO}, ${EMOTICON_INFO}`,
      );
      const timeElement = infoElement?.querySelector('.date time');
      const user = new ArcaUser(
        document.querySelector(`${ARTICLE_AUTHOR}, ${EMOTICON_AUTHOR}`),
      );

      const category =
        titleElement?.querySelector('.badge')?.textContent || '일반';
      const title = serializeText(titleElement) || '제목 없음';
      const author = user.toString() || '익명';
      const datetime = new Date(
        timeElement?.getAttribute('datetime') || Date.now(),
      );
      const formatter = Intl.DateTimeFormat('en-CA', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      });
      const datetimeString = formatter.format(datetime).replace(/:/g, '');
      const [date, time] = datetimeString.split(', ');
      // 아카콘 페이지에는 주소 링크가 없다. 목록 페이지, 검색어 등은 빼고 쓴다.
      const url =
        document.querySelector(ARTICLE_URL)?.href ||
        `${window.location.origin}${window.location.pathname}`;
      const id = url.match(/\/(?:(?:b\/[0-9a-z]+)|e)\/([0-9]+)/)?.[1] ?? 0;

      dispatch(setArticle({ id, category, title, author, date, time, url }));
    } catch (error) {
      console.warn(
        '[ContentCollector] 게시물 정보를 받아오지 못했습니다.',
        error,
      );
    }
  }, [dispatch, articleLoaded]);

  return null;
}

export default ContentCollector;

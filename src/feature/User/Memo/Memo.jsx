import { useLayoutEffect, useRef, useState } from 'react';
import { Box, Portal } from '@mui/material';
import { useDispatch, useSelector } from 'react-redux';

import { AuthorTag } from 'components';
import { EVENT_BOARD_REFRESH, EVENT_COMMENT_REFRESH } from 'constants/event';
import { useLoadChecker } from 'core/LoadChecker';
import { ArcaUser } from 'func/user';
import {
  FULL_LOADED,
  USER_INFO,
  USER_INFO_WITHOUT_NOTICE,
} from 'constants/selector';

import MemoInput from './MemoInput';
import info from './info';
import { updateNicks } from './nicks';
import { setInputUser } from './slice';

function Memo() {
  const dispatch = useDispatch();
  const loaded = useLoadChecker(FULL_LOADED);

  const { variant, memoAsBtn, memo } = useSelector(
    (state) => state[info.id].storage,
  );

  const memoContainers = useRef([]);
  const [infoList, setInfoList] = useState([]);

  // 렌더 컨테이너 생성
  useLayoutEffect(() => {
    if (!loaded) return undefined;

    const parse = () => {
      const list = [...document.querySelectorAll(USER_INFO)].map((e, index) => {
        const user = new ArcaUser(e);
        const container =
          memoContainers.current[index] || document.createElement('span');
        if (!container.classList.contains('memo')) {
          container.classList.add('memo');
          memoContainers.current.push(container);
        }
        e.append(container);

        // 댓글 검색은 같은 게시물을 여러 번 보여주므로 게시물 번호를 key로 쓰지 않는다.
        return { key: index, user, container };
      });

      setInfoList(list);
    };
    parse();
    window.addEventListener(EVENT_BOARD_REFRESH, parse);
    window.addEventListener(EVENT_COMMENT_REFRESH, parse);

    return () => {
      window.removeEventListener(EVENT_BOARD_REFRESH, parse);
      window.removeEventListener(EVENT_COMMENT_REFRESH, parse);
    };
  }, [loaded]);

  // 1페이지 한정 마지막으로 사용한 닉네임 갱신
  useLayoutEffect(() => {
    if (!loaded) return;

    const search = new URLSearchParams(window.location.search);
    const targetKeys = ['after', 'before', 'near'];

    const isKeywordSearch = targetKeys.some((key) => search.has(key));
    if (isKeywordSearch) return;

    const page = parseInt(search.get('p'), 10);
    if (page > 1) return;

    // 이용자마다 처음 나온 닉네임만 쓴다.
    const found = new Map();

    [...document.querySelectorAll(USER_INFO_WITHOUT_NOTICE)].forEach((e) => {
      const user = new ArcaUser(e);
      const id = user.toUID();

      if (Object.hasOwn(memo, id) && !found.has(id)) found.set(id, user.nick);
    });

    updateNicks(Object.fromEntries(found), memo);
  }, [loaded, memo]);

  // 메모 색상 처리
  useLayoutEffect(() => {
    const colorizeUser = () => {
      [...document.querySelectorAll(USER_INFO)].forEach((e) => {
        const id = new ArcaUser(e).toUID();

        if (memo[id]?.color) {
          e.style.setProperty('color', memo[id].color, 'important');
          e.style.setProperty('font-weight', 'bold');

          e.querySelector('a')?.style.setProperty(
            'color',
            memo[id].color,
            'important',
          );
        } else {
          e.style.removeProperty('color');
          e.style.removeProperty('font-weight');
          e.querySelector('a')?.style.removeProperty('color');
        }
      });
    };
    if (loaded) colorizeUser();
    window.addEventListener(EVENT_BOARD_REFRESH, colorizeUser);
    window.addEventListener(EVENT_COMMENT_REFRESH, colorizeUser);

    return () => {
      window.removeEventListener(EVENT_BOARD_REFRESH, colorizeUser);
      window.removeEventListener(EVENT_COMMENT_REFRESH, colorizeUser);
    };
  }, [memo, loaded]);

  const handleMemoClick = (e, user) => {
    if (!memoAsBtn) return;

    e.preventDefault();
    dispatch(setInputUser(user));
  };

  return (
    <>
      {variant !== 'none' &&
        infoList.map(({ key, user, container }) => {
          const id = user.toUID();
          const msg = memo[id]?.msg;
          // 빈 Portal도 이용자마다 렌더링과 이벤트 등록 비용이 들어 만들지 않는다.
          if (!msg) return null;

          const serializableUser = {
            id,
            nick: user.toString(),
            type: user.type,
          };

          return (
            <Portal key={key} container={container}>
              <Box
                component="span"
                onClick={(e) => handleMemoClick(e, serializableUser)}
              >
                <AuthorTag variant={variant}>{msg}</AuthorTag>
              </Box>
            </Portal>
          );
        })}
      <MemoInput />
    </>
  );
}

export default Memo;

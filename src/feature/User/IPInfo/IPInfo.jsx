import { useEffect, useRef, useState } from 'react';
import { Portal } from '@mui/material';

import { AuthorTag } from 'components';
import { FULL_LOADED, USER_INFO } from 'constants/selector';
import { EVENT_BOARD_REFRESH, EVENT_COMMENT_REFRESH } from 'constants/event';
import { useLoadChecker } from 'core/LoadChecker';
import { ArcaUser } from 'func/user';

import DB from './ip';

export default function IPInfo() {
  const loaded = useLoadChecker(FULL_LOADED);

  const infoContainer = useRef([]);
  const [infoList, setInfoList] = useState([]);

  useEffect(() => {
    if (!loaded) return undefined;

    const refreshUserInfo = () => {
      const list = [...document.querySelectorAll(USER_INFO)]
        .map((e, index) => {
          const user = new ArcaUser(e);
          if (user.type !== ArcaUser.TYPE_IP) return null;

          const ip = user.id;

          const { label, color } = Object.values(DB).find(({ list: ipList }) =>
            ipList.includes(ip),
          ) || { label: '고정', color: 'green' };

          const container =
            infoContainer.current[index] || document.createElement('span');
          if (!container.classList.contains('ip-info')) {
            container.classList.add('ip-info');
            infoContainer.current[index] = container;
          }
          e.append(container);

          // 댓글 검색은 같은 게시물을 여러 번 보여주므로 게시물 번호를 key로 쓰지 않는다.
          return { key: index, label, color, container };
        })
        .filter((e) => e);

      setInfoList(list);
    };
    refreshUserInfo();
    window.addEventListener(EVENT_BOARD_REFRESH, refreshUserInfo);
    window.addEventListener(EVENT_COMMENT_REFRESH, refreshUserInfo);
    return () => {
      window.removeEventListener(EVENT_BOARD_REFRESH, refreshUserInfo);
      window.removeEventListener(EVENT_COMMENT_REFRESH, refreshUserInfo);
    };
  }, [loaded]);

  return (
    <>
      {infoList.map(({ key, label, color, container }) => (
        <Portal key={key} container={container}>
          <AuthorTag color={color}>{label}</AuthorTag>
        </Portal>
      ))}
    </>
  );
}

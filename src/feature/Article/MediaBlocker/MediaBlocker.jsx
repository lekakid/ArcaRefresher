import { useCallback, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { GlobalStyles } from '@mui/material';

import {
  ARTICLE_LOADED,
  ARTICLE_MEDIA,
  DELETED_ALERT_LOADED,
} from 'constants/selector';
import { useLoadChecker } from 'core/LoadChecker';

import Blocker from './Blocker';
import info from './info';

const mediaBlockerStyles = (
  <GlobalStyles
    styles={{
      '.article-content [data-media-blocker]': {
        visibility: 'hidden',
      },
    }}
  />
);

export default function MediaBlocker() {
  const { blockAll, blockModerated } = useSelector(
    (state) => state[info.id].storage,
  );
  const articleLoaded = useLoadChecker(ARTICLE_LOADED);
  const alertLoaded = useLoadChecker(DELETED_ALERT_LOADED);
  const [blockList, setBlockList] = useState([]);

  useEffect(() => {
    if (!articleLoaded) return undefined;
    if (!(
      blockAll ||
      (blockModerated &&
        (alertLoaded || document.referrer.includes('/reports/')))
    ))
      return undefined;

    const images = [...document.querySelectorAll(ARTICLE_MEDIA)];
    // 같은 이미지가 여러 번 있을 수 있어 순번을 id로 쓴다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBlockList(images.map((element, id) => ({ id, element })));

    return () => setBlockList([]);
  }, [alertLoaded, articleLoaded, blockAll, blockModerated]);

  const show = useCallback((id) => {
    setBlockList((list) => list.filter((item) => item.id !== id));
  }, []);

  const showAll = useCallback(() => {
    setBlockList([]);
  }, []);

  if (blockList.length === 0) return null;

  return (
    <>
      {mediaBlockerStyles}
      {blockList.map(({ id, element }) => (
        <Blocker
          key={id}
          referenceElement={element}
          onShow={() => show(id)}
          onShowAll={blockList.length > 1 ? showAll : undefined}
        />
      ))}
    </>
  );
}

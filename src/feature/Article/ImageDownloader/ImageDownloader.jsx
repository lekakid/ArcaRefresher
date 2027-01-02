import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { GlobalStyles, Portal } from '@mui/material';

import {
  ARTICLE_BODY,
  ARTICLE_GIFS,
  ARTICLE_IMAGES,
  ARTICLE_LOADED,
  ARTICLE_MENU,
} from 'constants/selector';
import { useLoadChecker } from 'core/LoadChecker';

import ImageSelector from './components/ImageSelector';
import DownloadWidget from './components/DownloadWidget';
import DownloadPopup from './components/DownloadPopup';
import SaveIndicator from './components/SaveIndicator';
import OpenButton from './components/OpenButton';
import TopButton from './components/TopButton';
import info from './info';

// 시작을 기다리는 일괄 다운로드가 없는 상태
const NO_REQUEST = { list: [], origin: true };

const hideButtonStyles = (
  <GlobalStyles
    styles={{
      '#imageToZipBtn': {
        display: 'none',
      },
    }}
  />
);

export default function ImageDownloader() {
  const articleLoaded = useLoadChecker(ARTICLE_LOADED);

  const { enabled } = useSelector((state) => state[info.id].storage);
  const open = useSelector((state) => state[info.id].open);
  const [container] = useState(() => document.createElement('div'));
  const [request, setRequest] = useState(NO_REQUEST);

  useEffect(() => {
    if (!enabled) return;
    if (!articleLoaded) return;

    // 아카콘 페이지의 이미지는 모두 아카콘이라 게시물 이미지로 잡히지 않는다.
    const isEmotList = window.location.pathname.includes('/e/');
    if (
      !isEmotList &&
      !document.querySelector(`${ARTICLE_IMAGES}, ${ARTICLE_GIFS}`)
    ) {
      return;
    }

    const menu = document.querySelector(ARTICLE_MENU);
    if (!menu) {
      document
        .querySelector(ARTICLE_BODY)
        .insertAdjacentElement('afterend', container);
      return;
    }

    container.classList.toggle('float-start', true);
    // eslint-disable-next-line react-hooks/immutability
    container.style.display = 'inline';
    menu.insertAdjacentElement('afterbegin', container);

    return () => {
      container.style.display = '';
      container.remove();
    };
  }, [articleLoaded, container, enabled]);

  // 기능을 꺼도 진행 중인 다운로드와 결과 팝업은 유지한다.
  return (
    <>
      {enabled && (
        <>
          {hideButtonStyles}
          <TopButton />
          <Portal container={container}>
            <OpenButton />
          </Portal>
          <ImageSelector open={open} onConfirm={setRequest} />
        </>
      )}
      <DownloadWidget
        infoList={request.list}
        origin={request.origin}
        onDownloadStart={() => setRequest(NO_REQUEST)}
      />
      <DownloadPopup />
      <SaveIndicator />
    </>
  );
}

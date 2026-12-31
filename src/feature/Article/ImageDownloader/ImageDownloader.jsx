import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Button, GlobalStyles, Portal } from '@mui/material';
import PhotoLibraryIcon from '@mui/icons-material/PhotoLibrary';

import { ARTICLE_BODY, ARTICLE_LOADED, ARTICLE_MENU } from 'constants/selector';
import { useLoadChecker } from 'core/LoadChecker';

import ImageSelector from './components/ImageSelector';
import DownloadWidget from './components/DownloadWidget';
import DownloadPopup from './components/DownloadPopup';
import SaveIndicator from './components/SaveIndicator';
import {
  selectCopying,
  selectDownloadBusy,
  selectSaving,
  setOpen,
} from './slice';
import info from './info';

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
  const dispatch = useDispatch();
  const articleLoaded = useLoadChecker(ARTICLE_LOADED);

  const { enabled } = useSelector((state) => state[info.id].storage);
  const open = useSelector((state) => state[info.id].open);
  const busy = useSelector(selectDownloadBusy);
  const saving = useSelector(selectSaving);
  const copying = useSelector(selectCopying);
  const [container] = useState(() => document.createElement('div'));
  const [downloadInfoList, setDownloadInfoList] = useState([]);

  useEffect(() => {
    if (!enabled) return;
    if (!articleLoaded) return;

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
          <Portal container={container}>
            <Button
              sx={{
                borderColor: 'var(--color-border-outer)',
                color: 'var(--color-text-color)',
              }}
              size="small"
              startIcon={<PhotoLibraryIcon />}
              disabled={open || busy || saving || copying}
              onClick={() => dispatch(setOpen(true))}
            >
              리프레셔 다운로더
            </Button>
          </Portal>
          <ImageSelector
            open={open}
            onConfirm={(list) => setDownloadInfoList(list)}
          />
        </>
      )}
      <DownloadWidget
        infoList={downloadInfoList}
        onDownloadStart={() => setDownloadInfoList([])}
      />
      <DownloadPopup />
      <SaveIndicator />
    </>
  );
}

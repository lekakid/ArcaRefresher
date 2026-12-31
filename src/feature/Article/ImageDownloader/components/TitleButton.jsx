import { useEffect, useState } from 'react';
import { GlobalStyles, Portal } from '@mui/material';

import {
  ARTICLE_GIFS,
  ARTICLE_IMAGES,
  ARTICLE_LOADED,
} from 'constants/selector';
import { useLoadChecker } from 'core/LoadChecker';

import OpenButton from './OpenButton';

// .title의 글자는 파일 이름으로 쓰이므로 버튼은 .title 바깥에 형제로 둔다.
const TITLE_ROW = '.article-head .title-row';
const ROW_CLASS = 'ar-download-title-row';

// 긴 제목은 제목만 줄바꿈하고, 버튼은 줄 높이를 늘리지 않고 오른쪽 끝에 둔다.
const rowStyles = (
  <GlobalStyles
    styles={{
      [`.article-head .title-row.${ROW_CLASS}`]: {
        display: 'flex',
        alignItems: 'flex-start',
        gap: '0.5rem',
        '& > .title': {
          minWidth: 0,
          overflowWrap: 'anywhere',
        },
        '& > :last-child': {
          flexShrink: 0,
          marginLeft: 'auto',
          marginBlock: '-6px',
        },
      },
    }}
  />
);

export default function TitleButton() {
  const articleLoaded = useLoadChecker(ARTICLE_LOADED);
  const [container] = useState(() => document.createElement('div'));

  useEffect(() => {
    if (!articleLoaded) return;

    const row = document.querySelector(TITLE_ROW);
    if (!row) return;
    if (!document.querySelector(`${ARTICLE_IMAGES}, ${ARTICLE_GIFS}`)) return;

    row.classList.add(ROW_CLASS);
    row.append(container);

    return () => {
      container.remove();
      row.classList.remove(ROW_CLASS);
    };
  }, [articleLoaded, container]);

  return (
    <>
      {rowStyles}
      <Portal container={container}>
        <OpenButton compact />
      </Portal>
    </>
  );
}

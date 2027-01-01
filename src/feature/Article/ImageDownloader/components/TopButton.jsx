import { useEffect, useState } from 'react';
import { GlobalStyles, Portal } from '@mui/material';

import {
  ARTICLE_GIFS,
  ARTICLE_IMAGES,
  ARTICLE_LOADED,
} from 'constants/selector';
import { useLoadChecker } from 'core/LoadChecker';

import OpenButton from './OpenButton';
import { MOBILE_QUERY } from './mobileQuery';

const LINK_ROW = '.article-wrapper .article-link';
const ROW_CLASS = 'ar-download-link-row';
const BUTTON_CLASS = 'ar-download-top-button';
const PREFIX_CLASS = 'ar-download-url-prefix';

// 버튼은 주소 줄의 왼쪽에 띄우고, 주소는 위 여백으로 버튼과 높이를 맞춘다.
const rowStyles = (
  <GlobalStyles
    styles={{
      [`.body .board-article .article-link.${ROW_CLASS}`]: {
        position: 'relative',
        // 넓은 화면에서는 세로 중심을 맞추면 주소가 처져 보여 조금 올린다.
        marginBottom: '0.4rem',
        paddingTop: '0.15rem',
        overflowWrap: 'anywhere',
        [MOBILE_QUERY]: {
          marginBottom: '0.25rem',
          paddingTop: '0.3rem',
        },
        // 긴 주소가 버튼과 겹치지 않게 한다.
        [`&:has(> .${BUTTON_CLASS})`]: {
          paddingLeft: '11rem',
          [MOBILE_QUERY]: {
            paddingLeft: '7.5rem',
          },
        },
      },
      [`.${BUTTON_CLASS}`]: {
        position: 'absolute',
        top: '0.15rem',
        // 본문의 왼쪽 여백과 맞춘다.
        left: '0.8rem',
      },
      [`.${PREFIX_CLASS}`]: {
        [MOBILE_QUERY]: {
          display: 'none',
        },
      },
    }}
  />
);

// 모바일에서 숨길 수 있게 주소의 호스트와 /b를 span으로 감싼다. 주소의 글자는 바꾸지 않는다.
const wrapUrlPrefix = (link) => {
  const text = link?.firstChild;
  if (text?.nodeType !== Node.TEXT_NODE) return undefined;

  const prefix = text.data.match(/^\s*https?:\/\/[^/]+\/b(?=\/)/)?.[0];
  if (!prefix) return undefined;

  text.splitText(prefix.length);
  const span = document.createElement('span');
  span.className = PREFIX_CLASS;
  text.replaceWith(span);
  span.append(text);

  return () => {
    span.replaceWith(text);
    link.normalize();
  };
};

export default function TopButton() {
  const articleLoaded = useLoadChecker(ARTICLE_LOADED);
  const [container] = useState(() => {
    const element = document.createElement('div');
    element.className = BUTTON_CLASS;
    return element;
  });

  // 버튼이 없는 게시물에서도 주소를 같은 형식과 위치로 표시한다.
  useEffect(() => {
    if (!articleLoaded) return;

    const row = document.querySelector(LINK_ROW);
    if (!row) return;

    row.classList.add(ROW_CLASS);
    const unwrapUrlPrefix = wrapUrlPrefix(row.querySelector('a'));

    return () => {
      unwrapUrlPrefix?.();
      row.classList.remove(ROW_CLASS);
    };
  }, [articleLoaded]);

  useEffect(() => {
    if (!articleLoaded) return;

    const row = document.querySelector(LINK_ROW);
    if (!row) return;
    if (!document.querySelector(`${ARTICLE_IMAGES}, ${ARTICLE_GIFS}`)) return;

    row.append(container);

    return () => container.remove();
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

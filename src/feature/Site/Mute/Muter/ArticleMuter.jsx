import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { GlobalStyles } from '@mui/material';

import { ARTICLE_EMOTICON, ARTICLE_LOADED } from 'constants/selector';
import { useLoadChecker } from 'core/LoadChecker';

import { EARLY_EMOTICON_ATTR, getEmoticonMuteName } from '../func';
import { filterSelector } from '../selector';
import info from '../info';

const articleMuteStyles = (
  <GlobalStyles
    styles={{
      '.article-content': {
        '& .muted': {
          '& img, & video': {
            display: 'none',
          },
          '&::after': {
            position: 'inherit',
            bottom: 'unset',
            right: 'unset',
            content: '"[아카콘 뮤트됨]"',
            fontSize: 'inherit',
            background: 'unset',
            color: 'inherit',
            fontWeight: 'inherit',
            padding: 'unset',
          },
        },
      },
    }}
  />
);

function ArticleMuter() {
  const articleLoaded = useLoadChecker(ARTICLE_LOADED);

  const filter = useSelector(filterSelector);
  const { hideMutedMark, muteAllEmot } = useSelector(
    (state) => state[info.id].storage,
  );

  const [wrapped, setWrapped] = useState(false);

  // 이모티콘 랩핑
  useEffect(() => {
    if (!articleLoaded) return;

    const emotList = [...document.querySelectorAll(ARTICLE_EMOTICON)];

    emotList.forEach((e) => {
      const isInShopURL = e.parentElement.matches('a[href^="/e/"]');
      const isInNormalURL = e.closest('a:not([href^="/e/"])');

      const emot = isInShopURL ? e.parentElement : e;
      const root = isInShopURL
        ? e.parentElement.parentElement
        : e.parentElement;

      const wrapper = document.createElement(isInNormalURL ? 'a' : 'span');
      wrapper.classList.add('emoticon-wrapper');
      root.insertBefore(wrapper, emot);
      wrapper.appendChild(emot);
    });

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setWrapped(true);
  }, [articleLoaded]);

  // 이모티콘 뮤트
  useEffect(() => {
    if (!wrapped) return undefined;

    const muteArticle = () => {
      const articleImage = [...document.querySelectorAll(ARTICLE_EMOTICON)];
      articleImage.forEach((i) => {
        const wrapper = i.closest('.emoticon-wrapper');
        if (!wrapper) return;

        const name = getEmoticonMuteName(i, {
          urls: filter.emoticon.url,
          muteAllEmot,
        });
        if (name) {
          wrapper.classList.add('muted');
          wrapper.title = name;
        }
      });
    };

    const unmuteArticle = () => {
      document
        .querySelectorAll('.emoticon-wrapper.muted')
        .forEach((wrapper) => {
          wrapper.classList.remove('muted');
          wrapper.removeAttribute('title');
        });
    };

    muteArticle();
    // 여기부터는 wrapper의 뮤트 표시가 숨김을 맡는다.
    document
      .querySelectorAll(`[${EARLY_EMOTICON_ATTR}]`)
      .forEach((e) => e.removeAttribute(EARLY_EMOTICON_ATTR));
    window.addEventListener('load', muteArticle);
    return () => {
      window.removeEventListener('load', muteArticle);
      unmuteArticle();
    };
  }, [wrapped, filter.emoticon, hideMutedMark, muteAllEmot]);

  return articleMuteStyles;
}

export default ArticleMuter;

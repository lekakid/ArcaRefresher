import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { IconButton, Portal, Tooltip } from '@mui/material';
import ZoomInIcon from '@mui/icons-material/ZoomIn';

import { ConfirmDialog, useAsk } from 'components';
import {
  ARTICLE_GIFS,
  ARTICLE_IMAGES,
  ARTICLE_LOADED,
  ARTICLE,
  ARTICLE_VIDEOS,
} from 'constants/selector';
import { useLoadChecker } from 'core/LoadChecker';
import { EVENT_COMMENT_REFRESH } from 'constants/event';
import store from 'store';

import holdVideo from './func/holdVideo';
import info from './info';

const PREVIEW_SELECTOR =
  '.article-content img:not(.twemoji), .article-content video';

const styleEl = document.createElement('style');
document.body.append(styleEl);

function applyStyle(storage) {
  const {
    hideDefaultImage,
    resizeImage,
    resizeVideo,
    linkMediaSize,
    unvoteButton,
  } = storage;
  const videoWidth = linkMediaSize ? resizeImage : resizeVideo;

  const styles = [];

  // 대문 이미지 숨김
  if (hideDefaultImage) {
    styles.push(`
      #defaultImage { display: none; }
    `);
  }

  // 이미지 크기 조절
  styles.push(`
    .article-body img:not([class$="emoticon"]),
    .article-body video:not([controls]):not([class$="emoticon"]) {
      max-width: ${resizeImage}% !important;
    }
    /* 사이트가 GIF를 감싼 링크는 GIF 크기에 맞춰지므로 링크를 대신 줄인다 */
    .article-body a:has(video:not([controls]):not([class$="emoticon"])) {
      display: inline-block;
      max-width: ${resizeImage}% !important;
    }
    .article-body a:has(video:not([controls]):not([class$="emoticon"])) :is(a, video) {
      max-width: 100% !important;
    }
  `);

  // 영상 크기 조절
  styles.push(`
    .article-body video[controls],
    .article-body .fr-video.fr-dvi:has(> video[controls]) {
      max-width: ${videoWidth}% !important;
    }
    /* 영상 크기에 맞춰진 틀 안에서는 %의 기준이 본문이 아니므로 틀을 대신 줄인다 */
    .article-body .fr-video.fr-dvi > video[controls] {
      max-width: 100% !important;
    }
  `);

  // 비추천 숨김
  if (unvoteButton === 'hide') {
    styles.push(`
      #rateDownForm { display: none; }
    `);
  }

  styleEl.textContent = styles.join('\n\n');
}
applyStyle(store.getState()[info.id].storage);

export default function ArticleCustom() {
  const articleLoaded = useLoadChecker(ARTICLE_LOADED);
  const [confirm, confirmDialog] = useAsk(ConfirmDialog);

  const storage = useSelector((state) => state[info.id].storage);
  const {
    // 동작
    blockMediaNewWindow,
    unmuteVideo,
    ignoreSpoilerFilter,
    removeBlur,
    ignoreExternalLinkWarning,
    unvoteButton,
  } = storage;

  const [article, setArticle] = useState(null);
  const [fakePreview, setFakePreview] = useState(null);

  // 스타일 적용
  useLayoutEffect(() => {
    applyStyle(storage);
  }, [storage]);

  // 게시물 로드 확인 및 엘리먼트 저장
  useEffect(() => {
    if (articleLoaded) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setArticle(document.querySelector(ARTICLE));
    }
  }, [articleLoaded]);

  // 이미지, 영상 새 창에서 열기 방지
  useEffect(() => {
    if (!article || !blockMediaNewWindow) return;

    article
      .querySelectorAll(`${ARTICLE_IMAGES}, ${ARTICLE_GIFS}`)
      .forEach((i) => {
        const a = document.createElement('a');
        i.insertAdjacentElement('beforebegin', a);
        a.append(i);
      });
  }, [article, blockMediaNewWindow]);

  // 영상 뮤트 해제
  useEffect(() => {
    if (!article || !unmuteVideo) return undefined;

    const releases = [...article.querySelectorAll(ARTICLE_VIDEOS)].map(
      (video) => {
        // 이용자가 소리를 켜고 보는 영상은 멈추지 않는다.
        const watching = !video.paused && !video.muted;
        const release = watching ? undefined : holdVideo(video);
        video.volume = 0.5;
        video.muted = false;
        return release;
      },
    );

    return () => releases.forEach((release) => release?.());
  }, [article, unmuteVideo]);

  // 스포일러 경고 무시
  useEffect(() => {
    if (!article || !ignoreSpoilerFilter) return;

    document
      .querySelector('.spoiler-alert-content')
      ?.style.setProperty('display', 'none');
    document
      .querySelector('.spoiler-filter.active')
      ?.classList.remove('active');
  }, [article, ignoreSpoilerFilter]);

  // 블러 제거
  useEffect(() => {
    if (!article || !removeBlur) return undefined;

    const releaseBlur = () => {
      document.querySelectorAll('.blur').forEach((e) => {
        e.classList.remove('blur');
      });
    };

    releaseBlur();
    window.addEventListener(EVENT_COMMENT_REFRESH, releaseBlur);
    return () => {
      window.removeEventListener(EVENT_COMMENT_REFRESH, releaseBlur);
    };
  }, [article, removeBlur]);

  // 외부 링크 경고 무시
  useEffect(() => {
    if (!article || !ignoreExternalLinkWarning) return undefined;

    const releaseExternal = () => {
      article.querySelectorAll('a.external').forEach((e) => {
        e.href = e.href.replace(/^https:\/\/.*\/https:\/\//, 'https://');
        e.href = e.href.replace(/^https:\/\/.*\/http:\/\//, 'http://');
        e.classList.remove('external');
      });
    };

    releaseExternal();

    window.addEventListener(EVENT_COMMENT_REFRESH, releaseExternal);
    return () =>
      window.removeEventListener(EVENT_COMMENT_REFRESH, releaseExternal);
  }, [article, ignoreExternalLinkWarning]);

  // 비추천 재확인
  useEffect(() => {
    if (!article || unvoteButton !== 'confirm') return undefined;

    const ratedownButton = article.querySelector('#rateDown');
    if (!ratedownButton) return undefined;

    const ratedownClick = async (e) => {
      e.preventDefault();
      const value = await confirm({
        title: '비추천 재확인',
        content: '정말 비추천하시겠습니까?',
      });
      if (!value) return;

      ratedownButton.removeEventListener('click', ratedownClick);
      ratedownButton.click();
    };

    ratedownButton.addEventListener('click', ratedownClick);
    return () => ratedownButton.removeEventListener('click', ratedownClick);
  }, [article, unvoteButton, confirm]);

  // 미리보기 훼이크 걷어내기
  useEffect(() => {
    if (!article) return;

    const preview = article.querySelector(PREVIEW_SELECTOR);
    if (!preview) return;

    const computedStyle = window.getComputedStyle(preview);
    const display = computedStyle.getPropertyValue('display');
    if (display === 'none') return;

    const width = parseInt(computedStyle.getPropertyValue('width'), 10);
    const height = parseInt(computedStyle.getPropertyValue('height'), 10);

    if (width < 10 && height < 10) {
      const alterParent = document.createElement('span');
      preview.parentElement.insertAdjacentElement('afterbegin', alterParent);
      alterParent.append(preview);
      const container = document.createElement('span');
      preview.parentElement.insertAdjacentElement('afterbegin', container);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFakePreview({ container, preview });
    }
  }, [article]);

  const handleFakePreview = useCallback(() => {
    setFakePreview(({ preview, container }) => {
      preview.style = { width: '', height: '' };
      preview.parentElement.replaceWith(preview);
      container.remove();
    });
  }, []);

  return (
    <>
      {confirmDialog}
      {fakePreview && (
        <Portal container={fakePreview.container}>
          <Tooltip placement="right" title="미리보기 확대">
            <IconButton onClick={handleFakePreview} size="large">
              <ZoomInIcon />
            </IconButton>
          </Tooltip>
        </Portal>
      )}
    </>
  );
}

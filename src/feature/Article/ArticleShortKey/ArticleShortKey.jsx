import { useEffect, useRef } from 'react';

import { useContent } from 'core/ContentCollector';
import { useShortKey } from 'core/ShortKey/hooks';
import { useSnackbarAlert } from 'core/SnackbarAlert';
import { toggleScrap } from 'func/scrap';

import info from './info';

// 추천하면 사이트가 버튼에 붙이는 클래스
const RATED_CLASS = 'already';

function comment(e) {
  e.preventDefault();

  const comment = document.querySelector('#comment');
  if (!comment) return;
  const nav = document.querySelector('nav.navbar');
  const targetY = comment.offsetTop - nav.clientHeight;

  if (window.scrollY < comment.offsetTop - window.innerHeight) {
    window.scrollTo({ top: targetY });
  } else {
    document.querySelector('#comment textarea')?.focus();
  }
}

/**
 * 추천 버튼을 지켜보다가 추천되면 onSuccess를 실행합니다.
 * 실패는 사이트가 오류 창으로 알리므로 감시만 끝냅니다.
 * @param {Element} button        추천 버튼
 * @param {function} onSuccess    추천되면 실행할 함수
 * @return {function}             감시를 끝내는 함수
 */
function watchRecommend(button, onSuccess) {
  const observer = new MutationObserver((records) => {
    if (button.classList.contains(RATED_CLASS)) {
      observer.disconnect();
      onSuccess();
      return;
    }

    // 추천되지 않고 로딩 표시만 사라지면 실패한 것
    if (records.some(({ removedNodes }) => removedNodes.length > 0)) {
      observer.disconnect();
    }
  });
  observer.observe(button, { attributeFilter: ['class'], childList: true });

  return () => observer.disconnect();
}

function recommend({ setSnack, stopWatchRef }) {
  const button = document.querySelector('#rateUp');
  if (!button) return;

  // 연속으로 눌러도 하나만 감시한다
  stopWatchRef.current?.();
  // 이미 추천한 게시물은 사이트가 알린다
  if (!button.classList.contains(RATED_CLASS)) {
    stopWatchRef.current = watchRecommend(button, () =>
      setSnack({ type: 'success', msg: '추천했습니다.' }),
    );
  }

  button.click();
}

async function scrap({ content, setSnack }) {
  try {
    const isScrap = await toggleScrap(content.channel.id, content.article.id);

    setSnack(
      isScrap
        ? { type: 'success', msg: '스크랩했습니다.' }
        : { type: 'info', msg: '스크랩을 취소했습니다.' },
    );

    document.querySelector('#scrapForm .result').textContent = isScrap
      ? '스크랩 됨'
      : '스크랩';
  } catch (error) {
    console.warn('[ArticleShortKey] 스크랩하지 못했습니다.', error);
    setSnack({ type: 'error', msg: '스크랩하지 못했습니다. (서버 오류?)' });
  }
}

export default function ArticleShortKey() {
  const content = useContent();
  const setSnack = useSnackbarAlert();
  const stopWatchRef = useRef(null);

  useEffect(() => () => stopWatchRef.current?.(), []);

  useShortKey(info.id, 'comment', comment);
  useShortKey(info.id, 'recommend', () =>
    recommend({ setSnack, stopWatchRef }),
  );
  // 비로그인 상태에서는 서버가 거부하므로 등록하지 않는다
  useShortKey(
    info.id,
    'scrap',
    content.user && (() => scrap({ content, setSnack })),
  );

  return null;
}

import { useContent } from 'core/ContentCollector';
import { useShortKey } from 'core/ShortKey/hooks';
import { useSnackbarAlert } from 'core/SnackbarAlert';
import { toggleScrap } from 'func/scrap';

import info from './info';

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

function recommend() {
  document.querySelector('#rateUp').click();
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

  useShortKey(info.id, 'comment', comment);
  useShortKey(info.id, 'recommend', recommend);
  // 비로그인 상태에서는 서버가 거부하므로 등록하지 않는다
  useShortKey(
    info.id,
    'scrap',
    content.user && (() => scrap({ content, setSnack })),
  );

  return null;
}

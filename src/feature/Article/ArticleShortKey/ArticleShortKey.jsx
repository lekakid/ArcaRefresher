import { useContent } from 'core/ContentCollector';
import { useShortKey } from 'core/ShortKey/hooks';
import { useSnackbarAlert } from 'core/SnackbarAlert';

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

function scrap({ content, setSnack }) {
  fetch(
    `https://arca.live/api/scrap?slug=${content.channel.id}&articleId=${content.article.id}`,
  )
    .then((r) => r.json())
    .then((json) => {
      if (!json.result) {
        setSnack({ type: 'error', msg: '스크랩하지 못했습니다. (서버 오류?)' });
        return;
      }

      setSnack(
        json.isScrap
          ? { type: 'success', msg: '스크랩했습니다.' }
          : { type: 'info', msg: '스크랩을 취소했습니다.' },
      );

      document.querySelector('#scrapForm .result').textContent = json.isScrap
        ? '스크랩 됨'
        : '스크랩';
    })
    .catch(() => {
      setSnack({ type: 'error', msg: '스크랩하지 못했습니다. (서버 오류?)' });
    });
}

export default function ArticleShortKey() {
  const content = useContent();
  const setSnack = useSnackbarAlert();

  useShortKey(info.id, 'comment', comment);
  useShortKey(info.id, 'recommend', recommend);
  useShortKey(info.id, 'scrap', () => scrap({ content, setSnack }));

  return null;
}

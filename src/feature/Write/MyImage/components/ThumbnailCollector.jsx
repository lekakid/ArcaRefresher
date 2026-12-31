import { useEffect } from 'react';
import { useDispatch, useStore } from 'react-redux';

import {
  ARTICLE_GIFS,
  ARTICLE_IMAGES,
  ARTICLE_LOADED,
} from 'constants/selector';
import { useContent } from 'core/ContentCollector';
import { useLoadChecker } from 'core/LoadChecker';
import { getSignature, toUrl, URL_ATTRIBUTES } from 'func/imageUrl';

import info from '../info';
import { $setSource } from '../slice';
import { createFromSrc } from '../thumbnail';

// 게시물에는 잘못된 주소도 있을 수 있어 던지지 않고 null을 준다.
function parseUrl(address) {
  try {
    return toUrl(address);
  } catch (_) {
    return null;
  }
}

// 게시물에 저장된 자짤이 있으면 화면의 서명된 주소로 미리보기와 출처를 보충한다.
// 미리보기가 없던 자짤은 이 게시물의 이미지로 만들면 출처도 이 게시물로 바꾼다.
function ThumbnailCollector() {
  const dispatch = useDispatch();
  const store = useStore();
  const loaded = useLoadChecker(ARTICLE_LOADED);
  const { article } = useContent();

  useEffect(() => {
    if (!loaded || !article) return;

    // pathname -> 저장된 자짤
    const saved = new Map();
    Object.values(store.getState()[info.id].storage.imgList)
      .flat()
      .forEach((item) => {
        const pathname = parseUrl(item.url)?.pathname;
        if (!pathname) return;
        saved.set(pathname, [...(saved.get(pathname) ?? []), item]);
      });
    if (saved.size === 0) return;

    // 늦게 끝난 작업도 이 게시물 주소를 쓰도록 보관
    const source = article.url;

    document
      .querySelectorAll(`${ARTICLE_IMAGES}, ${ARTICLE_GIFS}`)
      .forEach((element) => {
        URL_ATTRIBUTES.forEach((name) => {
          const src = element.getAttribute(name);
          if (!src) return;
          const url = parseUrl(src);
          const items = saved.get(url?.pathname);
          if (!items || !getSignature(url)) return;
          // 같은 이미지는 한 번만 처리
          saved.delete(url.pathname);

          new Set(
            items.filter((item) => !item.source).map((item) => item.url),
          ).forEach((itemUrl) => {
            dispatch($setSource({ url: itemUrl, source }));
          });

          createFromSrc(items[0].url, src).then((result) => {
            if (!result?.created) return;
            const list = Object.values(
              store.getState()[info.id].storage.imgList,
            ).flat();
            new Set(items.map((item) => item.url)).forEach((itemUrl) => {
              const outdated = list.some(
                (item) => item.url === itemUrl && item.source !== source,
              );
              if (!outdated) return;
              dispatch($setSource({ url: itemUrl, source, replace: true }));
            });
          });
        });
      });
  }, [loaded, article, store, dispatch]);

  return null;
}

export default ThumbnailCollector;

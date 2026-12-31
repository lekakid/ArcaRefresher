import { useLayoutEffect } from 'react';
import { useSelector } from 'react-redux';

import { FULL_LOADED } from 'constants/selector';

import { useLoadChecker } from 'core/LoadChecker';
import { SIDEBAR_LINKS, muteSidebarLinks } from '../func';
import info from '../info';

function SidebarMuter() {
  const fullLoaded = useLoadChecker(FULL_LOADED);

  const { keyword, hideMutedMark } = useSelector(
    (state) => state[info.id].storage,
  );

  useLayoutEffect(() => {
    if (!fullLoaded) return undefined;

    const mute = () =>
      muteSidebarLinks(document.querySelectorAll(SIDEBAR_LINKS), {
        keyword,
        hideMutedMark,
      });

    mute();
    window.addEventListener('load', mute);

    return () => {
      window.removeEventListener('load', mute);
      const articles = document.querySelectorAll(`${SIDEBAR_LINKS}[data-orig]`);
      articles.forEach((e) => {
        e.innerHTML = e.dataset.orig;
        e.href = e.dataset.href;

        delete e.dataset.orig;
        delete e.dataset.href;
        e.style.removeProperty('display');
      });
    };
  }, [fullLoaded, hideMutedMark, keyword]);

  return null;
}

export default SidebarMuter;

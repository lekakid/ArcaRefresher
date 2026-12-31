import { serializeText } from 'func/dom';

import getSiteMute from './getSiteMute';

export const SIDEBAR_LINKS = '.right-sidebar .sidebar-item .link-list a';

export default function muteSidebarLinks(links, { keyword, hideMutedMark }) {
  const { keywords: arcaKeyword } = getSiteMute();
  const filter = new RegExp([...arcaKeyword, ...keyword].join('|') || '(?!)');

  links.forEach((e) => {
    // 다시 처리하면 원래 내용이 '[뮤트됨]'으로 덮인다.
    if (e.dataset.orig !== undefined) return;

    const title = serializeText(e);

    if (!filter.test(title)) return;

    if (hideMutedMark) {
      e.style.display = 'none';
    }
    e.dataset.orig = e.innerHTML;
    e.dataset.href = e.href;
    e.textContent = '[뮤트됨]';
    e.removeAttribute('href');
  });
}

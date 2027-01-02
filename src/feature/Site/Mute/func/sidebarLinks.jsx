import { serializeText } from 'func/dom';

import getSiteMute from './getSiteMute';

export const SIDEBAR_LINKS = '.right-sidebar .sidebar-item .link-list a';

// 뮤트한 링크의 원래 자식 노드와 href 속성값
const originals = new WeakMap();

export default function muteSidebarLinks(links, { keyword, hideMutedMark }) {
  const { keywords: arcaKeyword } = getSiteMute();
  const filter = new RegExp([...arcaKeyword, ...keyword].join('|') || '(?!)');

  links.forEach((e) => {
    // 다시 처리하면 원래 내용이 '[뮤트됨]'으로 덮인다.
    if (originals.has(e)) return;

    const title = serializeText(e);

    if (!filter.test(title)) return;

    if (hideMutedMark) {
      e.style.display = 'none';
    }
    originals.set(e, {
      nodes: [...e.childNodes],
      href: e.getAttribute('href'),
    });
    e.textContent = '[뮤트됨]';
    e.removeAttribute('href');
  });
}

export function unmuteSidebarLinks(links) {
  links.forEach((e) => {
    const original = originals.get(e);
    if (!original) return;

    e.replaceChildren(...original.nodes);
    if (original.href !== null) e.setAttribute('href', original.href);
    e.style.removeProperty('display');
    originals.delete(e);
  });
}

import { unsafeWindow } from '$';

import { useContent } from 'core/ContentCollector';
import { useShortKey } from 'core/ShortKey/hooks';

import info from './info';

function refresh() {
  window.location.reload();
}

function moveTop() {
  window.scrollTo(0, 0);
}

function prevChannel({ content }) {
  const { subList } = unsafeWindow.LiveConfig;
  const currentIndex = subList.indexOf(content.channel.id);
  if (currentIndex < 0) return;

  const prevIndex = (subList.length + currentIndex - 1) % subList.length;
  window.location.href = `https://arca.live/b/${subList[prevIndex]}`;
}

function nextChannel({ content }) {
  const { subList } = unsafeWindow.LiveConfig;
  const currentIndex = subList.indexOf(content.channel.id);
  if (currentIndex < 0) return;

  const nextIndex = (currentIndex + 1) % subList.length;
  window.location.href = `https://arca.live/b/${subList[nextIndex]}`;
}

export default function SiteShortKey() {
  const content = useContent();

  useShortKey(info.id, 'refresh', refresh);
  useShortKey(info.id, 'moveTop', moveTop);
  useShortKey(info.id, 'prevChannel', () => prevChannel({ content }));
  useShortKey(info.id, 'nextChannel', () => nextChannel({ content }));

  return null;
}

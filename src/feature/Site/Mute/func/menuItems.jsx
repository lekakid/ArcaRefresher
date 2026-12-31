import { getSlug, readMenuName } from 'core/ChannelName/parse';

import matchChannel from './matchChannel';

export const MENU_ITEMS = 'li.nav-item.dropdown a.dropdown-item';

export default function muteMenuItems(items, { channel, channelNames }) {
  const regex = new RegExp(channel.join('|') || '(?!)');

  items.forEach((item) => {
    const slug = getSlug(item);
    if (!slug) return;

    const name = readMenuName(item);
    if (matchChannel(regex, { slug, name }, channelNames)) {
      item.style.display = 'none';
    }
  });
}

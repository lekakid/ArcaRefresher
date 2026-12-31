import matchChannel from './matchChannel';

export const MUTED_AD_CLASS = 'ARMute-ad';
const SUPPORT_CLASS = 'ARMute-support';
const SUPPORT_URL = 'https://www.buymeacoffee.com/kinglekakid';

// 높이가 달라지면 목록이 밀리므로 광고 행을 복제해 내용만 바꾼다.
function createSupportRow(userAd) {
  const row = userAd.cloneNode(true);
  // 사이트가 id로 광고 문구를 찾아 움직인다.
  row.querySelectorAll('[id]').forEach((e) => {
    e.removeAttribute('id');
    e.removeAttribute('style');
  });
  row.classList.remove(MUTED_AD_CLASS);
  row.classList.add(SUPPORT_CLASS);
  row.href = SUPPORT_URL;
  row.target = '_blank';
  row.rel = 'noopener noreferrer';

  const setText = (selector, text) => {
    const element = row.querySelector(selector);
    if (element) element.textContent = text;
  };
  setText('.col-id > *', '리프레셔');
  setText('.col-ad > *', '후원');
  setText('.col-title > *', '아카 리프레셔 개발을 후원해 주세요');

  return row;
}

export function clearUserAd() {
  document.querySelectorAll(`.${SUPPORT_CLASS}`).forEach((e) => e.remove());
  document
    .querySelectorAll(`.${MUTED_AD_CLASS}`)
    .forEach((e) => e.classList.remove(MUTED_AD_CLASS));
}

/**
 * 채널 뮤트에 걸린 이용자 광고를 숨깁니다. 여러 번 실행해도 결과가 같습니다.
 */
export function muteUserAd(element, { channel, channelNames, hideMutedMark }) {
  clearUserAd();

  const slug = element?.href?.match(/arca\.live\/b\/([a-z0-9]+)/)?.[1];
  const regex = new RegExp(channel.join('|') || '(?!)');
  if (!slug || !matchChannel(regex, { slug }, channelNames)) return;

  element.classList.add(MUTED_AD_CLASS);
  if (hideMutedMark) return;

  element.after(createSupportRow(element));
}

import { BOARD_USER_AD } from 'constants/selector';

import { MUTED_AD_CLASS } from './userAd';

export const EARLY_EMOTICON_ATTR = 'data-ar-early-mute';
export const EARLY_COMMENT_STYLE_ID = 'ARMute-early-comment';

// 렌더링 전에 넣는 스타일과 React의 스타일이 함께 쓴다.
export const boardHideStyles = Object.fromEntries(
  [
    '.body .article-list .filtered-preview .vrow-preview',
    '.body .article-list .filtered-emoticon',
    `.hide-user-ad ${BOARD_USER_AD}, ${BOARD_USER_AD}.${MUTED_AD_CLASS}`,
    '.hide-service-notice .notice-service:not(:has(.col-ad))',
    '.hide-no-permission .vrow[href$="#c_"]',
    '.hide-closed-deal .vrow.ar-closed',
  ].map((selector) => [selector, { display: 'none !important' }]),
);

export function removeEarlyCommentStyle() {
  document.getElementById(EARLY_COMMENT_STYLE_ID)?.remove();
}

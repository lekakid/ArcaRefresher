// 개발 서버에서는 VITE_STATS_URL을 지정해야만 보낸다.
export const STATS_URL = import.meta.env.DEV
  ? (import.meta.env.VITE_STATS_URL ?? '')
  : 'https://arca-refresher-stats.lekakid.workers.dev/v1/reports';

export const REQUEST_TIMEOUT = 10 * 1000;

// 채널 이름처럼 페이지를 연 뒤 읽는 값이 준비될 때까지 기다리는 시간
export const START_DELAY = 3 * 1000;

// 보낼 때가 됐는지 확인하는 간격
export const CHECK_INTERVAL = 60 * 1000;

export const LOCK_NAME = 'ArcaRefresher/usage-stats';

// '보낼 내용' 창에 보이는 기능 순서. 없는 모듈은 뒤에 붙인다.
export const FEATURE_ORDER = [
  'ImageSearch',
  'ImageDownloader',
  'ExifExplorer',
  'Base64',
  '__ShortKey__',
  'UserProfile',
  'BoardCustom',
  'AnonymousNick',
  'Mute',
  'Memo',
  'MyImage',
  'TemporarySave',
  'ChannelManager',
  'ThemeCustomizer',
  'CategoryStyler',
  'CommentCustom',
  'ArticleCustom',
  'SiteCustom',
  'AutoRefresher',
  'MediaBlocker',
  'WriteCustom',
  '__ContextMenu__',
  '__SettingSync__',
];

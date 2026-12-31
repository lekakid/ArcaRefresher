const REPO = 'https://github.com/lekakid/ArcaRefresher';

const common = {
  namespace: 'LeKAKiD',
  author: 'LeKAKiD',
  description: 'Arca Live Extension',
  icon: `${REPO}/blob/develop/icon.png?raw=true`,
  homepageURL: REPO,
  supportURL: 'https://arca.live/b/namurefresher',
  match: ['https://arca.live/*'],
  exclude: ['https://arca.live/api/*'],
  connect: [
    'namu.la',
    'arca.live',
    'saucenao.com',
    'iqdb.org',
    'ascii2d.net',
    'raw.githubusercontent.com',
    'oauth2.googleapis.com',
    'www.googleapis.com',
    'arca-refresher-notice.lekakid.workers.dev',
    'arca-refresher-stats.lekakid.workers.dev',
  ],
  noframes: true,
  'run-at': 'document-start',
};

export const release = {
  ...common,
  name: 'Arca Refresher',
  downloadURL: `${REPO}/releases/latest/download/ArcaRefresher.user.js`,
  updateURL: `${REPO}/releases/latest/download/ArcaRefresher.meta.js`,
};

export const nightly = {
  ...common,
  name: 'Arca Refresher (Nightly)',
  downloadURL: `${REPO}/releases/download/nightly/ArcaRefresher.nightly.user.js`,
  updateURL: `${REPO}/releases/download/nightly/ArcaRefresher.nightly.meta.js`,
};

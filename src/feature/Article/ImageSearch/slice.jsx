import createConfigSlice from 'store/createConfigSlice';
import { BACKGROUND } from 'func/window';

import info from './info';

const defaultStorage = {
  // 동작
  contextMenuEnabled: true,
  openType: BACKGROUND,
  searchBySource: false,
  searchIqdbMethod: 'link',
  searchAscii2DMethod: 'link',
  // 사이트
  showGoogle: true,
  showYandex: true,
  showSauceNao: true,
  showIqdb: true,
  showAscii2D: true,
  showTraceMoe: true,
  showImgOps: true,
  showTinEye: true,
};

const slice = createConfigSlice(info, {
  defaultStorage,
  stats: {
    use: {
      google: 'Google 검색',
      yandex: 'Yandex 검색',
      saucenao: 'SauceNao 검색',
      iqdb: 'IQDB 검색',
      ascii2d: 'Ascii2D 검색',
      tracemoe: 'TraceMoe 검색',
      imgops: 'ImgOps 검색',
      tineye: 'TinEye 검색',
      all: '모든 사이트로 검색',
    },
  },
  sync: {},
});

export default slice.entry;

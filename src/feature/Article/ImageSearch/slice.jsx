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
  sync: {},
});

export default slice.entry;

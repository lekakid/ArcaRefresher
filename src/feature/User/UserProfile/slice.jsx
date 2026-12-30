import { FOREGROUND } from 'func/window';
import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  version: 1,
  // 모양
  avatar: true,
  showId: false,
  indicateMyComment: false,
  // 우클릭
  contextRange: 'nickname',
  openType: FOREGROUND,
};

const slice = createConfigSlice(info, {
  defaultStorage,
  sync: {},
});

export default slice.entry;

import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  version: 1,
  // 모양
  userinfoWidth: 10,
  rateCount: true,
  // 동작
  openArticleNewWindow: false,
  enhancedArticleManage: true,
  // 우클릭
  contextMenuEnabled: true,
};

const slice = createConfigSlice(info, {
  defaultStorage,
  sync: {},
});

export default slice.entry;

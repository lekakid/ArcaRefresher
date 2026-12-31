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
  stats: {
    set: {
      rateCount: '추천 수 표시',
      openArticleNewWindow: '게시물 새 창에서 열기',
      enhancedArticleManage: '개선된 게시물 관리 사용',
    },
    use: { openNew: '새 창으로 열기', scrap: '게시물 스크랩' },
  },
  sync: {},
});

export default slice.entry;

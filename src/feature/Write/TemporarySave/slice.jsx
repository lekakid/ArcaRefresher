import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  enabled: true,
  tempArticleList: {},
  importTitle: true,
  deleteOnCommit: true,
  autoSaveTime: 60,
};

const slice = createConfigSlice(info, {
  defaultStorage,
  stats: {
    set: { enabled: '사용' },
    use: { save: '직접 저장', load: '불러오기' },
  },
  // 작성 중인 글은 올리지 않는다.
  sync: { exclude: ['tempArticleList'] },
  initialState: {
    currentSlot: null,
    loadOpen: false,
  },
  reducers: {
    $addArticle(state, action) {
      const { slot, title, content, savedAt } = action.payload;

      state.storage.tempArticleList[slot] = { title, content, savedAt };
    },
    $removeArticle(state, action) {
      const { slot } = action.payload;

      delete state.storage.tempArticleList[slot];
      // 지운 글이 자동 저장으로 되살아나지 않게 연결을 끊는다.
      if (String(state.currentSlot) === String(slot)) state.currentSlot = null;
    },
    $removeArticles(state, action) {
      const { slots } = action.payload;

      slots.forEach((slot) => {
        delete state.storage.tempArticleList[slot];
        if (String(state.currentSlot) === String(slot)) {
          state.currentSlot = null;
        }
      });
    },
    setCurrentSlot(state, action) {
      state.currentSlot = action.payload;
    },
    setLoadOpen(state, action) {
      state.loadOpen = action.payload;
    },
  },
});

export const {
  $addArticle,
  $removeArticle,
  $removeArticles,
  $set,
  setCurrentSlot,
  setLoadOpen,
} = slice.actions;

export default slice.entry;

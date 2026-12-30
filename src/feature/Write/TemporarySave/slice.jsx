import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  enabled: true,
  tempArticleList: {},
  templateMode: false,
  importTitle: true,
  deleteOnCommit: true,
  autoSaveTime: 60,
};

const slice = createConfigSlice(info, {
  defaultStorage,
  // 작성 중인 글은 올리지 않는다.
  sync: { exclude: ['tempArticleList'] },
  initialState: {
    currentSlot: null,
    loadOpen: false,
  },
  reducers: {
    $addArticle(state, action) {
      const { slot, title, content } = action.payload;

      state.storage.tempArticleList[slot] = { title, content };
    },
    $removeArticle(state, action) {
      const { slot } = action.payload;

      delete state.storage.tempArticleList[slot];
    },
    $removeArticles(state, action) {
      const { slots } = action.payload;

      slots.forEach((slot) => {
        delete state.storage.tempArticleList[slot];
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

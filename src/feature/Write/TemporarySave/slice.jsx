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
    $setArticleList(state, action) {
      state.storage.tempArticleList = action.payload;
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
  $setArticleList,
  $set,
  setCurrentSlot,
  setLoadOpen,
} = slice.actions;

export default slice.entry;

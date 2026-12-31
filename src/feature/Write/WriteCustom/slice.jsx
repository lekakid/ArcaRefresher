import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  version: 1,
  // 모양
  categoryAlign: true,
};

const slice = createConfigSlice(info, {
  defaultStorage,
  stats: {
    set: { categoryAlign: '카테고리 모양 수정' },
  },
  sync: {},
});

export default slice.entry;

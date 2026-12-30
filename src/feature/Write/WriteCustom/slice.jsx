import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  version: 1,
  // 모양
  categoryAlign: true,
};

const slice = createConfigSlice(info, {
  defaultStorage,
  sync: {},
});

export default slice.entry;

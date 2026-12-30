import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  version: 1,
  // 모양
  categoryAlign: true,
  fixDarkModeWriteForm: true,
};

const slice = createConfigSlice(info, {
  defaultStorage,
});

export default slice.entry;

import createConfigSlice from 'store/createConfigSlice';

import info from './info';

const defaultStorage = {
  contextMenuEnabled: true,
};

const slice = createConfigSlice(info, {
  defaultStorage,
  stats: {
    use: { open: 'EXIF 뷰어 열기' },
  },
  sync: {},
});

export default slice.entry;

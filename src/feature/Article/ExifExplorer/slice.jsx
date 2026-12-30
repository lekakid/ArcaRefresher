import createConfigSlice from 'store/createConfigSlice';

import info from './info';

const defaultStorage = {
  contextMenuEnabled: true,
};

const slice = createConfigSlice(info, {
  defaultStorage,
  sync: {},
});

export default slice.entry;

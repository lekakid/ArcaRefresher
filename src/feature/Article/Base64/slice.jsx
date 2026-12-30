import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  version: 0,
  enabled: false,
  autoDecode: true,
  clipboardDecode: true,
};

const slice = createConfigSlice(info, {
  defaultStorage,
  sync: {},
  initialState: {
    temporaryDisabled: false,
  },
  reducers: {
    toggleTemporaryDisabled(state) {
      state.temporaryDisabled = !state.temporaryDisabled;
    },
  },
});

export const { toggleTemporaryDisabled } = slice.actions;

export default slice.entry;

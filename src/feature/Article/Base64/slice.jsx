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
  stats: {
    set: { enabled: '사용', autoDecode: '자동 복호화' },
    use: { popup: '복사한 코드 풀기', encode: '인코딩' },
  },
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

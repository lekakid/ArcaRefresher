import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  version: 1,
  // 모양
  unfoldLongComment: false,
  modifiedIndicator: false,
  reverseComment: false,
  hideVoiceComment: false,
  // 동작
  foldComment: false,
  wideClickArea: true,
  alternativeSubmitKey: '',
};

const slice = createConfigSlice(info, {
  defaultStorage,
  sync: {},
});

export default slice.entry;

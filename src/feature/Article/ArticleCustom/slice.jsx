import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  version: 1,
  // 모양
  hideDefaultImage: false,
  resizeImage: 100,
  resizeVideo: 100,
  hideUnvote: false,
  // 동작
  blockMediaNewWindow: false,
  unmuteVideo: false,
  ignoreExternalLinkWarning: false,
  removeBlur: true,
  ignoreSpoilerFilter: false,
  ratedownGuard: false,
};

const slice = createConfigSlice(info, {
  defaultStorage,
});

export default slice.entry;

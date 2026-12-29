import createConfigSlice from 'store/createConfigSlice';
import { getValue } from 'store/storage';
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

function updater(storage, defaultValue) {
  // version 0 => 1
  const version = storage?.version || 0;

  switch (version) {
    case 0: {
      const keys = Object.keys(defaultValue).filter((k) => k !== 'version');
      const entries = [];
      const oldLayoutValues = getValue('LayoutCustom');
      if (oldLayoutValues) {
        entries.push(
          ...Object.entries(oldLayoutValues).filter((pair) =>
            keys.includes(pair[0]),
          ),
        );
      }
      const oldExpValues = getValue('ExperienceCustom');
      if (oldExpValues) {
        entries.push(
          ...Object.entries(oldExpValues).filter((pair) =>
            keys.includes(pair[0]),
          ),
        );
      }

      return { ...defaultValue, ...Object.fromEntries(entries) };
    }
    default:
      console.warn('지원하지 않는 버전 데이터입니다.', storage);
      return defaultValue;
  }
}

const slice = createConfigSlice(info, {
  defaultStorage,
  updater,
});

export default slice.entry;

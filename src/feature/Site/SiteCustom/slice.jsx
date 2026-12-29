import { getValue } from 'store/storage';
import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultFavicon = {
  '': '',
  google: 'https://www.google.com/s2/favicons?sz=64&domain=google.com',
  gmail: 'https://ssl.gstatic.com/ui/v1/icons/mail/rfr/gmail.ico',
  naver: 'https://www.google.com/s2/favicons?sz=64&domain=naver.com',
  custom: '',
};

const defaultStorage = {
  version: 1,
  // 모양
  notifyPosition: 'right',
  navControlPosition: 'bottom right',
  navControlItemDirection: 'row',
  searchBar: true,
  userName: true,
  recentVisit: 'afterAd',
  sideMenu: true,
  sideContents: true,
  sideBests: true,
  fontSizeEnabled: false,
  fontSize: 15,
  // 동작
  spoofTitle: '',
  presetFavicon: '',
  spoofFavicon: '',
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
  reducers: {
    // 모양
    $setNotifyPosition(state, action) {
      state.storage.notifyPosition = action.payload;
    },
    // 동작
    $setPresetFavicon(state, action) {
      state.storage.presetFavicon = action.payload;
      state.storage.spoofFavicon = defaultFavicon[action.payload];
    },
  },
});

export const {
  // 모양
  $setNotifyPosition,
  // 동작
  $setPresetFavicon,
} = slice.actions;

export default slice.entry;

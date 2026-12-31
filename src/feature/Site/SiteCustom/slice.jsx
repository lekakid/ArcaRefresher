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

const slice = createConfigSlice(info, {
  defaultStorage,
  stats: {
    set: { fontSizeEnabled: '사이트 전체 폰트 크기 설정' },
  },
  sync: {},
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

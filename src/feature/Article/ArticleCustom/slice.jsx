import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  version: 2,
  // 모양
  hideDefaultImage: false,
  resizeImage: 100,
  resizeVideo: 100,
  // show: 표시, confirm: 재확인, hide: 숨김
  unvoteButton: 'show',
  // 동작
  blockMediaNewWindow: false,
  unmuteVideo: false,
  ignoreExternalLinkWarning: false,
  removeBlur: true,
  ignoreSpoilerFilter: false,
};

function updater(storage, defaultValue) {
  if (!storage) return defaultValue;

  const version = storage.version || 0;

  switch (version) {
    case 0:
    case 1: {
      // 비추천 버튼 숨김과 비추천 방지를 합침. 숨긴 버튼은 누를 수 없으므로 숨김이 우선한다.
      if (storage.hideUnvote) storage.unvoteButton = 'hide';
      else storage.unvoteButton = storage.ratedownGuard ? 'confirm' : 'show';
      delete storage.hideUnvote;
      delete storage.ratedownGuard;
      storage.version = 2;
      return storage;
    }
    default:
      console.warn('지원하지 않는 버전 데이터입니다.', storage);
      return defaultValue;
  }
}

const slice = createConfigSlice(info, {
  defaultStorage,
  stats: {
    set: {
      ignoreSpoilerFilter: '스포일러 경고 무시',
      removeBlur: '블러 제거',
      ignoreExternalLinkWarning: '외부 링크 오픈 시 경고 무시',
    },
  },
  updater,
  sync: {},
});

export default slice.entry;

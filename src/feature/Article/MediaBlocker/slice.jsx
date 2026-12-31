import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  version: 1,
  blockAll: false,
  blockModerated: true,
};

function updater(storage, defaultValue) {
  if (!storage) return defaultValue;

  const version = storage.version || 0;

  switch (version) {
    case 0: {
      // 삭제, 신고 게시물 차단을 합침. 둘 다 끈 경우에만 끈다.
      storage.blockModerated =
        (storage.blockDeleted ?? true) || (storage.blockReported ?? true);
      delete storage.blockDeleted;
      delete storage.blockReported;
      storage.version = 1;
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
      blockAll: '모든 게시물의 이미지 차단',
      blockModerated: '삭제·신고된 게시물 이미지 차단',
    },
  },
  updater,
  sync: {},
});

export default slice.entry;

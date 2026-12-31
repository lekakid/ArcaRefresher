import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  version: 1,
  blockAll: false,
  blockModerated: true,
};

const migrations = [
  {
    from: 0,
    since: '4.1.0',
    // 삭제, 신고 게시물 차단을 합침. 둘 다 끈 경우에만 끈다.
    migrate({ blockDeleted, blockReported, ...storage }) {
      const blockModerated = (blockDeleted ?? true) || (blockReported ?? true);
      return { ...storage, blockModerated };
    },
  },
];

const slice = createConfigSlice(info, {
  defaultStorage,
  stats: {
    set: {
      blockAll: '모든 게시물의 이미지 차단',
      blockModerated: '삭제·신고된 게시물 이미지 차단',
    },
  },
  migrations,
  sync: {},
});

export default slice.entry;

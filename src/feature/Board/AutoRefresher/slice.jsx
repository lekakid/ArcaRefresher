import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  version: 1,
  enabled: true,
  refreshOnArticle: false,
  progressPos: 'bottom left',
};

const migrations = [
  {
    from: 0,
    since: '4.0.0',
    // 갱신 시간 설정을 사용 여부로 변환
    migrate({ countdown, refreshOnArticle, progressPos }) {
      return {
        enabled: countdown !== 0,
        ...(refreshOnArticle !== undefined && { refreshOnArticle }),
        ...(progressPos !== undefined && { progressPos }),
      };
    },
  },
];

const slice = createConfigSlice(info, {
  defaultStorage,
  stats: {
    set: { enabled: '사용', refreshOnArticle: '게시물 조회 중에도 갱신' },
  },
  sync: {},
  migrations,
});

export default slice.entry;

import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  version: 1,
  enabled: true,
  refreshOnArticle: false,
  progressPos: 'bottom left',
};

function updater(storage, defaultValue) {
  // version 0 => 1
  const version = storage?.version || 0;

  switch (version) {
    case 0: {
      if (!storage) return defaultValue;

      // 갱신 시간 설정을 사용 여부로 변환
      const {
        countdown,
        refreshOnArticle = defaultValue.refreshOnArticle,
        progressPos = defaultValue.progressPos,
      } = storage;

      return {
        ...defaultValue,
        enabled: countdown !== 0,
        refreshOnArticle,
        progressPos,
      };
    }
    default:
      console.warn('지원하지 않는 버전 데이터입니다.', storage);
      return defaultValue;
  }
}

const slice = createConfigSlice(info, {
  defaultStorage,
  stats: {
    set: { enabled: '사용', refreshOnArticle: '게시물 조회 중에도 갱신' },
  },
  sync: {},
  updater,
});

export default slice.entry;

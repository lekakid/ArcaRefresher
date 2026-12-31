import createConfigSlice from 'store/createConfigSlice';
import { list } from 'store/sync/rules';
import info from './info';

const defaultStorage = {
  version: 1,
  enabled: true,
  keyTable: [],
};

// 예전 ShortKey의 동작 이름
const LEGACY_ACTIONS = {
  refresh: 'SiteShortKey/refresh',
  moveTop: 'SiteShortKey/moveTop',
  prevChannel: 'SiteShortKey/prevChannel',
  nextChannel: 'SiteShortKey/nextChannel',
  write: 'BoardShortKey/write',
  prevCategory: 'BoardShortKey/prevCategory',
  nextCategory: 'BoardShortKey/nextCategory',
  prev: 'BoardShortKey/prev',
  next: 'BoardShortKey/next',
  goBoard: 'BoardShortKey/goBoard',
  goBest: 'BoardShortKey/goBest',
  comment: 'ArticleShortKey/comment',
  recommend: 'ArticleShortKey/recommend',
  scrap: 'ArticleShortKey/scrap',
};

const migrations = [
  {
    from: 0,
    since: '4.1.0',
    sources: ['ShortKey'],
    // 둘 다 있으면 예전 버전으로 되돌려 쓰던 것이므로 예전 키를 따른다.
    migrate(storage, { ShortKey: legacy }) {
      if (typeof legacy !== 'object') return storage;

      const keyTable = (Array.isArray(legacy.keyTable) ? legacy.keyTable : [])
        .filter((item) => Object.hasOwn(LEGACY_ACTIONS, item?.action))
        .map(({ action, key }) => ({ action: LEGACY_ACTIONS[action], key }));
      return { ...defaultStorage, ...legacy, keyTable };
    },
  },
];

const slice = createConfigSlice(info, {
  defaultStorage,
  migrations,
  stats: {
    set: { enabled: '사용' },
    has: { customKey: ['바꾼 키', ({ keyTable }) => keyTable.length > 0] },
    use: {
      comment: '댓글 목록/입력창으로 이동',
      recommend: '게시물 추천',
      scrap: '게시물 스크랩',
      write: '글 작성',
      prevCategory: '이전 카테고리',
      nextCategory: '다음 카테고리',
      prev: '이전 글/게시판 이전 페이지',
      next: '다음 글/게시판 다음 페이지',
      goBoard: '게시물 조회 직전으로/검색 첫 페이지로/검색 조건 해제',
      goBest: '개념글 페이지 토글',
      refresh: '새로고침',
      moveTop: '가장 위로 스크롤',
      prevChannel: '이전 구독 채널',
      nextChannel: '다음 구독 채널',
    },
  },
  sync: { rules: { keyTable: list('action') } },
  reducers: {
    $setKey(state, action) {
      const { action: updatedAction, key: updatedKey } = action.payload;
      const exist = state.storage.keyTable.findIndex(
        (t) => t.action === updatedAction,
      );
      if (exist > -1) {
        state.storage.keyTable[exist].key = updatedKey;
        return;
      }
      state.storage.keyTable.push(action.payload);
    },
    $resetKey(state, action) {
      const { action: updatedAction } = action.payload;
      const exist = state.storage.keyTable.findIndex(
        (t) => t.action === updatedAction,
      );
      if (exist > -1) {
        state.storage.keyTable.splice(exist, 1);
      }
    },
    $resetKeyMap(state) {
      state.storage.keyTable = [];
    },
  },
});

export const { $setKey, $resetKey, $resetKeyMap } = slice.actions;

export default slice.entry;

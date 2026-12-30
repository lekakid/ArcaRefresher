import createConfigSlice from 'store/createConfigSlice';
import { deleteValue, getValue, setValue } from 'store/storage';
import { list } from 'store/sync/rules';
import info from './info';

const defaultStorage = {
  enabled: true,
  keyTable: [],
};

const LEGACY_KEY = 'ShortKey';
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

function migrateLegacyStorage() {
  const legacy = getValue(LEGACY_KEY);
  if (!legacy) return;

  const keyTable = (legacy.keyTable ?? [])
    .filter(({ action }) => Object.hasOwn(LEGACY_ACTIONS, action))
    .map(({ action, key }) => ({ action: LEGACY_ACTIONS[action], key }));

  // 새 값이 있어도 덮는다. 예전 버전에서 내보낸 설정을 가져오면 예전 키가 다시 생긴다.
  setValue(info.id, { ...defaultStorage, ...legacy, keyTable });
  deleteValue(LEGACY_KEY);
}

migrateLegacyStorage();

const slice = createConfigSlice(info, {
  defaultStorage,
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

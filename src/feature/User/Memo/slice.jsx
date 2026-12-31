import { deleteValue, getValue } from 'store/storage';
import createConfigSlice from 'store/createConfigSlice';
import { map } from 'store/sync/rules';

import cleanText from './cleanText';
import info from './info';

const defaultStorage = {
  version: 2,
  contextRange: 'nickname',
  variant: 'badge',
  memoAsBtn: true,
  memo: {},
};

const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const cleanMemo = (item) =>
  Object.fromEntries(
    Object.entries(item).map(([key, value]) => [key, cleanText(value)]),
  );

// 닉네임은 캐시(nicks.jsx)로 옮겼다. 원격, 가져온 파일에도 쓰므로 여기서는 지우기만 한다.
function removeNick(memo) {
  return Object.fromEntries(
    Object.entries(memo).map(([key, item]) => {
      if (!isObject(item)) return [key, item];

      const rest = { ...item };
      delete rest.nick;
      return [key, rest];
    }),
  );
}

function formatUpdater(storage, defaultValue) {
  const version = storage?.version || 0;

  switch (version) {
    // version 0 => 1
    case 0: {
      const memo = Object.fromEntries(
        Object.entries(storage?.memo ?? {}).map(([key, msg]) => [key, { msg }]),
      );
      const data = getValue('UserColor');
      if (data) {
        Object.entries(data.color).forEach(([key, color]) => {
          (memo[key] ??= {}).color = color;
        });
        deleteValue('UserColor');
      }

      const updateStorage = { ...storage };
      updateStorage.memo = memo;
      updateStorage.version = 1;
      return formatUpdater(updateStorage, defaultValue);
    }
    // version 1 => 2
    case 1: {
      const updateStorage = { ...storage, version: 2 };
      // 없는 memo를 빈 객체로 만들면 병합에서 삭제로 보인다.
      if (isObject(storage.memo)) updateStorage.memo = removeNick(storage.memo);
      return updateStorage;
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
      contextRange: [
        '우클릭 메뉴 호출 범위',
        { articleItem: '게시글', nickname: '닉네임' },
      ],
    },
    has: {
      memo: [
        '남긴 메모',
        ({ memo }) =>
          Object.values(memo).some((item) => !!(item?.msg || item?.color)),
      ],
    },
  },
  sync: { rules: { memo: map() } },
  updater: formatUpdater,
  initialState: {
    inputUser: null,
  },
  reducers: {
    $setMemo(state, action) {
      const { user } = action.payload;
      const memo = cleanMemo(action.payload.memo);
      if (memo.msg === '' && memo.color === '') {
        delete state.storage.memo[user];
        return;
      }

      state.storage.memo[user] = memo;
    },
    $setMemoList(state, action) {
      state.storage.memo = Object.fromEntries(
        Object.entries(action.payload).map(([user, memo]) => [
          user,
          cleanMemo(memo),
        ]),
      );
    },
    setInputUser(state, action) {
      state.inputUser = action.payload;
    },
  },
});

export const { $setMemo, $setMemoList, setInputUser } = slice.actions;

export default slice.entry;

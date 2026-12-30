import createConfigSlice from 'store/createConfigSlice';
import { map } from 'store/sync/rules';
import info from './info';

const defaultStorage = {
  version: 3,
  enabled: false,
  current: '',
  theme: {},
};

function updater(storage, defaultValue) {
  if (!storage) return defaultValue;

  // version 0 => 3
  const version = storage?.version || 0;

  switch (version) {
    case 0:
    case 1:
    case 2: {
      // [from, to]
      const remapTable = [
        ['highlight-color', 'bg-highlight'],
        ['user-highlight', 'bg-highlight-user'],
        ['border-navbar', 'bd-navbar'],
        ['border-outer', 'bd-outer'],
        ['border-inner', 'bd-inner'],
        ['btn-hover', 'bd-btn-hover'],
        ['visited-article', 'article-visited'],
      ];
      const entries = Object.entries(storage.theme || {})
        .filter(([, value]) => value)
        .map(([key, value]) => {
          remapTable.forEach(([from, to]) => {
            if (!value[to] && from in value) {
              value[to] = value[from];
              delete value[from];
            }
          });

          return [key, value];
        });

      const updatedStorage = { ...storage };
      updatedStorage.theme = Object.fromEntries(entries);
      updatedStorage.version = 3;

      return updatedStorage;
    }
    default:
      console.warn('지원하지 않는 버전 데이터입니다.', storage);
      return defaultValue;
  }
}

// 병합으로 사라진 프리셋은 선택을 해제한다.
function normalize(storage) {
  if (Object.hasOwn(storage.theme, storage.current)) return storage;
  return { ...storage, current: '' };
}

const slice = createConfigSlice(info, {
  defaultStorage,
  sync: { rules: { theme: map() }, normalize },
  updater,
  reducers: {
    $setCurrent(state, action) {
      state.storage.current = action.payload;
    },
    $setPreset(state, action) {
      const { key, preset } = action.payload;
      if (preset) state.storage.theme[key] = preset;
      else delete state.storage.theme[key];
    },
    $renamePreset(state, action) {
      const { prev, next } = action.payload;
      if (next in state.storage.theme) return;
      state.storage.theme[next] = state.storage.theme[prev];
      delete state.storage.theme[prev];
      if (state.storage.current === prev) state.storage.current = next;
    },
  },
});

export const { $setCurrent, $setPreset, $renamePreset } = slice.actions;

export default slice.entry;

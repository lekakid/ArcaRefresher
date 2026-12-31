import createConfigSlice from 'store/createConfigSlice';
import channelNameInfo from 'core/ChannelName/info';
import { map, record } from 'store/sync/rules';

import { applyChanges, readDraft } from './func/draft';
import info from './info';

/**
 * 테마 하나. 사용자가 바꾼 색만 가지며, 없는 색은 사이트의 색을 따른다.
 * @typedef {Object} Theme
 * @property {boolean} single  사이트가 다크 테마여도 라이트 색상으로 표시할지 여부
 * @property {Object<string, string>} light  변수 이름('--color-' 제외) -> 색상
 * @property {Object<string, string>} dark
 */

const defaultStorage = {
  version: 4,
  enabled: false,
  // 전체 적용할 테마의 이름. ''이면 사이트 색을 그대로 쓰는 기본 테마
  current: '',
  // 테마 이름 -> Theme. 이름이 채널 slug와 같으면 그 채널에 항상 적용한다
  theme: {},
  // 편집 패널의 위치. float, left, right, bottom
  panel: 'float',
};

// version 0~2 => 3. [from, to]
const REMAP_V3 = [
  ['highlight-color', 'bg-highlight'],
  ['user-highlight', 'bg-highlight-user'],
  ['border-navbar', 'bd-navbar'],
  ['border-outer', 'bd-outer'],
  ['border-inner', 'bd-inner'],
  ['btn-hover', 'bd-btn-hover'],
  ['visited-article', 'article-visited'],
];

// version 3 => 4. [from, to, 이전 기본값]
// 사이트에서 이름이 바뀌어 적용되지 않던 색이다. 이전 기본값은 사용자가 고른 색이
// 아니므로 옮기지 않는다. 옮기면 다크 테마의 글자가 갑자기 검게 바뀐다.
const REMAP_V4 = [
  ['text-color', 'text', '#000000'],
  ['link-color', 'link', '#0275d8'],
  ['link-card-focus', 'bg-link-card-focus', '#eee'],
  ['broken-link-color', 'link-broken', 'red'],
  ['text-highlight', 'bg-text-highlight', 'yellow'],
  ['text-color-reverse', 'text-opposite', '#d3d3d3'],
];

function toV3(preset) {
  const next = { ...preset };
  REMAP_V3.forEach(([from, to]) => {
    if (!next[to] && from in next) {
      next[to] = next[from];
      delete next[from];
    }
  });
  return next;
}

function toV4(preset) {
  const colors = { ...preset };
  REMAP_V4.forEach(([from, to, prevDefault]) => {
    const color = colors[from];
    delete colors[from];
    if (color && color !== prevDefault) colors[to] ??= color;
  });
  // 이전에는 라이트와 다크에 같은 색이 적용됐다.
  return { single: false, light: colors, dark: { ...colors } };
}

function updater(storage, defaultValue) {
  if (!storage) return defaultValue;

  const version = storage.version || 0;
  if (version > 3) {
    console.warn('지원하지 않는 버전 데이터입니다.', storage);
    return defaultValue;
  }

  const theme = Object.fromEntries(
    Object.entries(storage.theme || {})
      .filter(([, preset]) => preset)
      .map(([name, preset]) => [
        name,
        toV4(version < 3 ? toV3(preset) : preset),
      ]),
  );
  return { ...storage, theme, version: 4 };
}

// 병합으로 사라진 테마는 선택을 해제한다.
function normalize(storage) {
  if (Object.hasOwn(storage.theme, storage.current)) return storage;
  return { ...storage, current: '' };
}

const slice = createConfigSlice(info, {
  defaultStorage,
  stats: {
    set: { enabled: '사용' },
    has: {
      theme: ['만든 테마', ({ theme }) => Object.keys(theme).length > 0],
      // 이름이 채널 slug와 같은 테마는 그 채널에 적용된다
      channelTheme: [
        '채널 전용 테마',
        ({ theme }, state) =>
          Object.keys(theme).some((name) =>
            Object.hasOwn(state[channelNameInfo.id].names, name),
          ),
      ],
    },
  },
  sync: {
    // 화면 크기는 기기마다 다르다.
    exclude: ['panel'],
    rules: { theme: map(record({ light: map(), dark: map() })) },
    normalize,
  },
  updater,
  initialState: {
    // 편집 중인 초안(Draft). null이면 편집하지 않는 상태
    draft: readDraft(),
  },
  reducers: {
    // payload는 toChanges의 결과
    $applyChanges(state, action) {
      Object.assign(state.storage, applyChanges(state.storage, action.payload));
    },
    setDraft(state, action) {
      state.draft = action.payload;
    },
  },
});

export const { $set, $applyChanges, setDraft } = slice.actions;

export default slice.entry;

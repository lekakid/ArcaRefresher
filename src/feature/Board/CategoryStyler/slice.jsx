import createConfigSlice from 'store/createConfigSlice';
import { map } from 'store/sync/rules';
import info from './info';

const defaultStorage = {
  color: {},
};

const slice = createConfigSlice(info, {
  defaultStorage,
  stats: {
    has: {
      // 초기화해도 빈 값의 스타일이 남는다
      style: [
        '지정한 스타일',
        ({ color }) =>
          Object.values(color).some((channel) =>
            Object.values(channel ?? {}).some(
              (style) =>
                !!(
                  style?.badge ||
                  style?.bgcolor ||
                  style?.bold ||
                  style?.through ||
                  style?.disableVisited
                ),
            ),
          ),
      ],
    },
  },
  sync: { rules: { color: map(map()) } },
  initialState: {
    // 편집 창을 연 글머리 id. 닫혀 있으면 null
    editing: null,
  },
  reducers: {
    $setCategoryStyle(state, action) {
      const { channel, category, value } = action.payload;
      if (!state.storage.color[channel]) state.storage.color[channel] = {};
      state.storage.color[channel][category] = value;
    },
    $setStyle(state, action) {
      const { channel, color } = action.payload;
      state.storage.color[channel] = color;
    },
    setEditing(state, action) {
      state.editing = action.payload;
    },
  },
});

export const { $setCategoryStyle, $setStyle, setEditing } = slice.actions;

export default slice.entry;

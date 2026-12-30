import createConfigSlice from 'store/createConfigSlice';
import { map } from 'store/sync/rules';
import info from './info';

const defaultStorage = {
  color: {},
};

const slice = createConfigSlice(info, {
  defaultStorage,
  sync: { rules: { color: map(map()) } },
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
  },
});

export const { $setCategoryStyle, $setStyle } = slice.actions;

export default slice.entry;

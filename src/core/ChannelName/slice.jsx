import { createSlice } from '@reduxjs/toolkit';

import info from './info';

const slice = createSlice({
  name: info.id,
  initialState: {
    // slug -> 채널 이름
    names: {},
  },
  reducers: {
    mergeNames(state, action) {
      // 값이 달라진 항목만 고쳐서, 바뀐 것이 없으면 참조를 유지한다.
      Object.entries(action.payload).forEach(([slug, name]) => {
        if (Object.hasOwn(state.names, slug) && state.names[slug] === name)
          return;
        state.names[slug] = name;
      });
    },
  },
});

export const { mergeNames } = slice.actions;

export default [info.id, slice.reducer];

import { createSlice } from '@reduxjs/toolkit';
import info from './info';

const initialState = {
  open: false,
  opacity: 1,
  drawer: true,
  selection: '__VersionInfo__',
  group: null,
  query: '',
};

export const slice = createSlice({
  name: info.id,
  initialState,
  reducers: {
    setOpen(state, action) {
      state.open = action.payload;
      if (!action.payload) state.query = '';
    },
    setOpacity(state, action) {
      state.opacity = action.payload;
    },
    setDrawer(state, action) {
      state.drawer = action.payload;
    },
    setSelection(state, action) {
      state.selection = action.payload;
      state.query = '';
    },
    setGroup(state, action) {
      state.group = action.payload;
    },
    setQuery(state, action) {
      state.query = action.payload;
    },
  },
});

export const {
  setOpen,
  setOpacity,
  setDrawer,
  setSelection,
  setGroup,
  setQuery,
} = slice.actions;

export default [info.id, slice.reducer];

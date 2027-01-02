import { createSlice } from '@reduxjs/toolkit';

import { getValue } from 'store/storage';

import info from './info';

const defaultStorage = {
  version: 1,

  // @temporary 4.1.0 설정 버튼 이동 안내
  // 옮긴 설정 버튼의 위치를 알고 있는지 여부
  movedNoticeDone: false,
};

const initialState = {
  storage: getValue(info.id, defaultStorage),
  open: false,
  opacity: 1,
  drawer: true,
  selection: '__VersionInfo__',
  group: null,
  query: '',
  // @temporary 4.1.0 설정 버튼 이동 안내
  movedNotice: false,
};

export const slice = createSlice({
  name: info.id,
  initialState,
  reducers: {
    // @temporary 4.1.0 설정 버튼 이동 안내
    $setMovedNoticeDone(state, action) {
      state.storage.movedNoticeDone = action.payload;
    },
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
    // @temporary 4.1.0 설정 버튼 이동 안내
    setMovedNotice(state, action) {
      state.movedNotice = action.payload;
    },
  },
});

export const {
  $setMovedNoticeDone,
  setOpen,
  setOpacity,
  setDrawer,
  setSelection,
  setGroup,
  setQuery,
  setMovedNotice,
} = slice.actions;

export default [info.id, slice.reducer];

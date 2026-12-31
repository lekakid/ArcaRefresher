import { GM_info } from '$';
import { createSlice } from '@reduxjs/toolkit';

import { getValue } from 'store/storage';

import { TYPE_MINOR } from './func';
import info from './info';

const defaultStorage = {
  version: 2,

  lastVersion: GM_info.script.version,
  checkedVersion: GM_info.script.version,
  notiLevel: TYPE_MINOR,
};

const migrations = [
  {
    from: 0,
    to: 2,
    since: '4.1.0',
    sources: ['VersionInfo'],
    // id를 바꾸기 전에 쓰던 키의 값이 남아 있으면 그것을 쓴다.
    migrate: (storage, { VersionInfo }) => VersionInfo ?? storage,
  },
];

const initialState = {
  storage: getValue(info.id, defaultStorage, { migrations }),
  // since는 창에서 '신규'를 판정할 기준 버전
  // list는 자동으로 연 창이 보여줄 목록. null이면 수동으로 연 창
  changeLog: { open: false, since: '', list: null },
};

export const slice = createSlice({
  name: info.id,
  initialState,
  reducers: {
    $setLastVersion(state, action) {
      state.storage.lastVersion = action.payload;
    },
    $setCheckedVersion(state, action) {
      state.storage.checkedVersion = action.payload;
    },
    $setNotiLevel(state, action) {
      state.storage.notiLevel = action.payload;
    },
    openChangeLog(state, action) {
      state.changeLog = { open: true, since: action.payload, list: null };
    },
    openAutoChangeLog(state, action) {
      const { since, list } = action.payload;
      state.changeLog = { open: true, since, list };
    },
    closeChangeLog(state) {
      state.changeLog.open = false;
    },
  },
});

export const {
  $setLastVersion,
  $setCheckedVersion,
  $setNotiLevel,
  openChangeLog,
  openAutoChangeLog,
  closeChangeLog,
} = slice.actions;

export default [info.id, slice.reducer];

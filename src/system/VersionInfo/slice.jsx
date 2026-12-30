import { GM_info } from '$';
import { createSlice } from '@reduxjs/toolkit';

import { deleteValue, getValue } from 'store/storage';

import { TYPE_MINOR } from './func';
import info from './info';

const defaultStorage = {
  version: 1,

  lastVersion: GM_info.script.version,
  checkedVersion: GM_info.script.version,
  notiLevel: TYPE_MINOR,
};

// NOTE 3.44 릴리즈에 끼워넣기 대신 그냥 직접 불러오는 형태
// 3.45 업데이트 직후 알림이 문제일 뿐 손실되어도 딱히 문제 없는 데이터이기 때문
// 3.46 릴리즈 쯤에 삭제
const prev = getValue('VersionInfo');
if (prev) {
  deleteValue('VersionInfo');
}
const current = getValue(info.id, defaultStorage);

const initialState = {
  storage: prev ?? current,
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

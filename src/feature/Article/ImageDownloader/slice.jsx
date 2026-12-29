import { createSlice } from '@reduxjs/toolkit';

import { getValue } from 'store/storage';
import info from './info';

const defaultStorage = {
  // 동작 설정
  enabled: true,
  contextMenuEnabled: true,
  downloadOrigin: true,
  originToClipboard: false,
  // 파일 포맷
  startWithZero: false,
  fileName: '%title%',
  zipName: '%title%',
  zipExtension: 'zip',
  zipImageName: '%num%',
};

const initialState = {
  storage: getValue(info.id, defaultStorage),
  open: false,
  // 진행 중이거나 마지막으로 끝난 ZIP 다운로드
  download: null,
  popupOpen: false,
};

const isBusy = (download) =>
  download?.status === 'running' || download?.status === 'saving';

export const slice = createSlice({
  name: info.id,
  initialState,
  reducers: {
    // 동작 설정
    $toggleEnable(state) {
      state.storage.enabled = !state.storage.enabled;
    },
    $toggleContextMenu(state) {
      state.storage.contextMenuEnabled = !state.storage.contextMenuEnabled;
    },
    $toggleDownloadOrigin(state) {
      state.storage.downloadOrigin = !state.storage.downloadOrigin;
    },
    $toggleOriginToClipboard(state) {
      state.storage.originToClipboard = !state.storage.originToClipboard;
    },
    // 파일 포멧
    $toggleStartWithZero(state) {
      state.storage.startWithZero = !state.storage.startWithZero;
    },
    $setFileName(state, action) {
      state.storage.fileName = action.payload;
    },
    $setZipName(state, action) {
      state.storage.zipName = action.payload;
    },
    $setZipExtension(state, action) {
      state.storage.zipExtension = action.payload;
    },
    $setZipImageName(state, action) {
      state.storage.zipImageName = action.payload;
    },
    // 상태
    setOpen(state, action) {
      // 다운로드 중에는 새 다운로드를 시작할 수 없다.
      if (action.payload && isBusy(state.download)) return;

      state.open = action.payload;
    },
    startDownload(state, action) {
      if (isBusy(state.download)) return;

      const { fileName, thumbs } = action.payload;
      state.download = {
        status: 'running',
        fileName,
        items: thumbs.map((thumb) => ({
          thumb,
          status: 'wait',
          loaded: 0,
          total: null,
        })),
      };
      // 본문을 가리지 않게 접은 상태로 시작한다.
      state.popupOpen = false;
    },
    updateDownloadItem(state, action) {
      const { index, ...changes } = action.payload;
      const item = state.download?.items[index];
      if (item) Object.assign(item, changes);
    },
    setDownloadStatus(state, action) {
      const { download } = state;
      if (!download) return;

      download.status = action.payload;
      if (isBusy(download)) return;

      // 중단되어 받는 중으로 남은 항목은 대기 상태로 되돌린다.
      download.items.forEach((item) => {
        if (item.status === 'get' || item.status === 'retry') {
          item.status = 'wait';
        }
      });
    },
    closeDownload(state) {
      if (!isBusy(state.download)) state.download = null;
    },
    setPopupOpen(state, action) {
      state.popupOpen = action.payload;
    },
  },
});

export const {
  // 동작 설정
  $toggleEnable,
  $toggleContextMenu,
  $toggleDownloadOrigin,
  $toggleOriginToClipboard,
  // 파일 포맷
  $toggleStartWithZero,
  $setFileName,
  $setZipName,
  $setZipExtension,
  $setZipImageName,
  // 상태
  setOpen,
  startDownload,
  updateDownloadItem,
  setDownloadStatus,
  closeDownload,
  setPopupOpen,
} = slice.actions;

export const selectDownloadBusy = (state) => isBusy(state[info.id].download);

export default [info.id, slice.reducer];

import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  version: 1,
  // 동작 설정
  enabled: true,
  contextMenuEnabled: true,
  downloadOrigin: true,
  originToClipboard: false,
  // 일괄 다운로드 창에서 마지막으로 고른 원본 여부
  bulkOrigin: true,
  // 파일 포맷
  startWithZero: false,
  fileName: '%title%',
  zipName: '%title%',
  zipExtension: 'zip',
  zipImageName: '%num%',
};

const migrations = [
  {
    from: 0,
    since: '4.1.0',
    // 일괄 다운로드가 함께 쓰던 원본 설정을 따로 나눈다.
    migrate: (storage) => ({
      ...storage,
      bulkOrigin: storage.downloadOrigin ?? true,
    }),
  },
];

const isBusy = (download) =>
  download?.status === 'running' || download?.status === 'saving';

// 우클릭 메뉴의 저장, 복사 작업이 대기 중이거나 진행 중인지 여부
export const isPending = (save) =>
  save?.status === 'wait' || save?.status === 'get' || save?.status === 'retry';

const slice = createConfigSlice(info, {
  defaultStorage,
  stats: {
    set: {
      enabled: '다운로더 사용',
      downloadOrigin: '우클릭 저장 시 원본 이미지 저장',
    },
    use: {
      bulk: '일괄 다운로드',
      save: '이미지 저장',
      copy: '클립보드로 복사',
      copyUrl: '이미지 주소 복사',
    },
  },
  // 마지막으로 고른 값은 기기마다 따로 둔다.
  sync: { exclude: ['bulkOrigin'] },
  migrations,
  initialState: {
    open: false,
    // 진행 중이거나 마지막으로 끝난 ZIP 다운로드
    download: null,
    popupOpen: false,
    // 우클릭 메뉴의 저장, 복사 작업
    saves: [],
  },
  reducers: {
    // 상태
    setOpen(state, action) {
      // 다운로드나 저장, 복사 중에는 새 다운로드를 시작할 수 없다.
      if (
        action.payload &&
        (isBusy(state.download) || state.saves.some(isPending))
      ) {
        return;
      }

      state.open = action.payload;
    },
    startDownload(state, action) {
      if (isBusy(state.download) || state.saves.some(isPending)) return;

      // 끝난 저장, 복사의 표시를 지운다.
      state.saves = [];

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
    addSave(state, action) {
      const { id, kind, path } = action.payload;
      if (isBusy(state.download)) return;

      // 복사는 이미지와 상관없이 하나만 다룬다.
      const same = (save) =>
        save.kind === kind && (kind === 'copy' || save.path === path);
      if (state.saves.some((save) => same(save) && isPending(save))) return;

      // 끝난 표시는 새 작업으로 교체한다.
      state.saves = state.saves.filter((save) => !same(save));
      state.saves.push({
        id,
        kind,
        path,
        status: 'wait',
        loaded: 0,
        total: null,
      });
    },
    updateSave(state, action) {
      const { id, ...changes } = action.payload;
      const save = state.saves.find((item) => item.id === id);
      // 끝난 작업의 상태는 바꾸지 않는다.
      if (isPending(save)) Object.assign(save, changes);
    },
    removeSave(state, action) {
      state.saves = state.saves.filter((save) => save.id !== action.payload);
    },
  },
});

export const {
  // 동작 설정
  $set,
  // 상태
  setOpen,
  startDownload,
  updateDownloadItem,
  setDownloadStatus,
  closeDownload,
  setPopupOpen,
  addSave,
  updateSave,
  removeSave,
} = slice.actions;

export const selectDownloadBusy = (state) => isBusy(state[info.id].download);
export const selectSaving = (state) =>
  state[info.id].saves.some((save) => save.kind === 'save' && isPending(save));
export const selectCopying = (state) =>
  state[info.id].saves.some((save) => save.kind === 'copy' && isPending(save));

export default slice.entry;

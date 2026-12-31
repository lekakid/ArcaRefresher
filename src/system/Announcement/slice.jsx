import createConfigSlice from 'store/createConfigSlice';

import info from './info';

// 공지 목록은 설정 저장소가 아닌 캐시에 둔다
const defaultStorage = {
  version: 1,

  // null이면 아직 답하지 않음
  receive: null,
  etag: '',
  readIds: [],
};

const initialState = {
  dialogOpen: false,
  // 공지사항 창에서 알림을 켜려고 해 동의를 묻는 중
  consentRequested: false,
  // 캐시에서 읽었거나 서버에서 받은 { etag, notices }
  loaded: null,
  cacheRead: false,
  // 페이지를 연 뒤 필요한 첫 확인이 끝나 카드를 띄워도 되는지
  cardReady: false,
  // 목록을 비울 때마다 바뀌며, 그 전에 시작한 요청과 캐시 읽기의 결과를 버린다
  session: 0,
};

function clear(state) {
  state.loaded = null;
  state.session += 1;
}

const { actions, entry } = createConfigSlice(info, {
  defaultStorage,
  initialState,
  reducers: {
    $applyNotices(state, action) {
      // 끈 뒤에 도착한 다른 탭의 결과는 버린다
      if (state.storage.receive !== true) return;

      const { etag, ids } = action.payload;
      state.storage.etag = etag;
      state.storage.readIds = state.storage.readIds.filter((id) =>
        ids.includes(id),
      );
    },
    $disableReceive(state) {
      state.storage.receive = false;
      state.storage.etag = '';
      clear(state);
    },
    // 설정 저장소에 목록을 두던 나이틀리의 값을 지운다
    $dropLegacyNotices(state) {
      delete state.storage.notices;
    },
    $markRead(state, action) {
      const id = action.payload;
      if (!state.storage.readIds.includes(id)) state.storage.readIds.push(id);
    },
    setLoaded(state, action) {
      state.loaded = action.payload;
    },
    clearLoaded: clear,
    setCacheRead(state) {
      state.cacheRead = true;
    },
    setCardReady(state) {
      state.cardReady = true;
    },
    openDialog(state) {
      state.dialogOpen = true;
    },
    closeDialog(state) {
      state.dialogOpen = false;
    },
    openConsent(state) {
      state.consentRequested = true;
    },
    closeConsent(state) {
      state.consentRequested = false;
    },
  },
});

export const {
  $set,
  $applyNotices,
  $disableReceive,
  $dropLegacyNotices,
  $markRead,
  setLoaded,
  clearLoaded,
  setCacheRead,
  setCardReady,
  openDialog,
  closeDialog,
  openConsent,
  closeConsent,
} = actions;

export default entry;

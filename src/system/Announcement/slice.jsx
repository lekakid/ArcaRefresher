import createConfigSlice from 'store/createConfigSlice';

import info from './info';

// 공지 목록은 설정 저장소가 아닌 캐시에 둔다
const defaultStorage = {
  version: 2,

  // 첫 안내를 봤는지
  guided: false,
  // 접속 정보 제공 동의
  consent: false,
  // 새 공지 알림(자동 수신). 동의해야 동작한다
  receive: true,
  etag: '',
  readIds: [],
};

const migrations = [
  {
    from: 1,
    since: '4.1.0',
    // 알림 동의와 자동 수신을 나눔. 알림을 켰던 경우만 동의한 것으로 본다.
    migrate({ receive, ...storage }) {
      return {
        ...storage,
        guided: receive !== null && receive !== undefined,
        consent: receive === true,
        receive: true,
      };
    },
  },
];

const initialState = {
  dialogOpen: false,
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
  migrations,
  // 다른 사람의 설정 파일을 가져와도 동의한 것이 되지 않게 한다
  portable: false,
  initialState,
  reducers: {
    $applyNotices(state, action) {
      // 동의가 풀린 뒤에 도착한 다른 탭의 결과는 버린다
      if (state.storage.consent !== true) return;

      const { etag, ids } = action.payload;
      state.storage.etag = etag;
      state.storage.readIds = state.storage.readIds.filter((id) =>
        ids.includes(id),
      );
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
  },
});

export const {
  $set,
  $applyNotices,
  $markRead,
  setLoaded,
  clearLoaded,
  setCacheRead,
  setCardReady,
  openDialog,
  closeDialog,
} = actions;

export default entry;

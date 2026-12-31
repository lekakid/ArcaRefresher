import createConfigSlice from 'store/createConfigSlice';
import { map, set } from 'store/sync/rules';

import { trimEmotURL } from './func';
import info from './info';

const defaultStorage = {
  version: 4,
  contextRange: 'nickname',
  hideCount: false,
  hideMutedMark: false,
  muteIncludeReply: false,
  hideUserAd: false,
  hideServiceNotice: false,
  hideNoPermission: false,
  hideClosedDeal: true,
  user: [],
  keyword: [],
  channel: [],
  muteAllEmot: false,
  emoticon: {},
  category: {},
};

function updater(storage, defaultValue) {
  if (!storage) return defaultValue;

  // version 0 => 1
  const version = storage?.version || 0;

  switch (version) {
    case 0: {
      const data = Object.fromEntries(
        Object.entries(storage.emoticon).map(([key, emot]) => {
          emot.url = emot.url.map((u) => trimEmotURL(u));
          return [key, emot];
        }),
      );

      storage.emoticon = data;
      storage.version = 1;
      return updater(storage, defaultValue);
    }
    case 1: {
      if (storage.boardBarPos === 'afterbegin')
        storage.boardBarPos = 'beforebegin';
      storage.version = 2;
      return updater(storage, defaultValue);
    }
    case 2: {
      // 카운트 바 숨김을 위치 설정에 합침
      if (storage.hideCountBar) storage.boardBarPos = 'none';
      delete storage.hideCountBar;
      storage.version = 3;
      return updater(storage, defaultValue);
    }
    case 3: {
      // 카운트 바를 칩으로 바꾸며 위치 설정은 숨김 여부만 남김
      storage.hideCount = storage.boardBarPos === 'none';
      delete storage.boardBarPos;
      storage.version = 4;
      return storage;
    }
    default:
      console.warn('지원하지 않는 버전 데이터입니다.', storage);
      return defaultValue;
  }
}

const slice = createConfigSlice(info, {
  defaultStorage,
  sync: {
    rules: {
      user: set,
      keyword: set,
      channel: set,
      // bundle과 url은 순서가 짝이라 묶음 단위로 다룬다.
      emoticon: map(),
      category: map(map()),
    },
  },
  updater,
  reducers: {
    $addUser(state, action) {
      state.storage.user.push(action.payload);
    },
    $removeUser(state, action) {
      const index = state.storage.user.indexOf(action.payload);
      state.storage.user.splice(index, 1);
    },
    $setUser(state, action) {
      state.storage.user = action.payload;
    },
    $addKeyword(state, action) {
      state.storage.keyword.push(action.payload);
    },
    $setKeyword(state, action) {
      state.storage.keyword = action.payload;
    },
    $setChannel(state, action) {
      state.storage.channel = action.payload;
    },
    $addEmoticon(state, action) {
      const { id, emoticon } = action.payload;
      if (state.storage.emoticon[id]) {
        const { bundle, url } = state.storage.emoticon[id];

        const updatedBundle = [...bundle, ...emoticon.bundle];
        const updatedUrl = [...url, ...emoticon.url];

        state.storage.emoticon[id] = {
          ...state.storage.emoticon[id],
          bundle: updatedBundle.filter(
            (e, i) => updatedBundle.indexOf(e) === i,
          ),
          url: updatedUrl.filter((e, i) => updatedUrl.indexOf(e) === i),
        };
      } else {
        state.storage.emoticon[id] = emoticon;
      }
    },
    $removeEmoticon(state, action) {
      const { id, emotId, url } = action.payload;

      if (id && (emotId || url)) {
        if (!state.storage.emoticon[id]) {
          console.warn(`[Mute] 없는 이모티콘 삭제 시도 (${id})`);
          return;
        }

        let index = state.storage.emoticon[id].bundle.indexOf(emotId);
        if (index === -1) index = state.storage.emoticon[id].url.indexOf(url);

        state.storage.emoticon[id].bundle = state.storage.emoticon[
          id
        ].bundle.filter((_e, i) => i !== index);
        state.storage.emoticon[id].url = state.storage.emoticon[id].url.filter(
          (_u, i) => i !== index,
        );
        return;
      }

      if (id) {
        if (!state.storage.emoticon[id]) {
          console.warn(`[Mute] 없는 이모티콘 삭제 시도 (${id})`);
          return;
        }

        delete state.storage.emoticon[id];
        return;
      }

      console.warn(`[Mute] $removeEmoticon Payload 오류`);
    },
    $setEmoticonList(state, action) {
      state.storage.emoticon = action.payload;
    },
    $setCategoryConfig(state, action) {
      const { channel, category, config } = action.payload;
      if (!state.storage.category[channel])
        state.storage.category[channel] = {};
      state.storage.category[channel][category] = config;
    },
  },
});

export const {
  $set,
  $addUser,
  $removeUser,
  $setUser,
  $addKeyword,
  $setKeyword,
  $setChannel,
  $addEmoticon,
  $removeEmoticon,
  $setEmoticonList,
  $setCategoryConfig,
} = slice.actions;

export default slice.entry;

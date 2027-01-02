import createConfigSlice from 'store/createConfigSlice';
import { map, set } from 'store/sync/rules';

import { isEmoticonId } from './func/emoticon';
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

const migrations = [
  {
    from: 1,
    to: 4,
    since: '4.1.0',
    // 카운트 바를 칩으로 바꾸며 위치와 숨김 설정은 숨김 여부만 남긴다.
    migrate({ hideCountBar, boardBarPos, ...storage }) {
      const hideCount = !!hideCountBar || boardBarPos === 'none';
      return { ...storage, hideCount };
    },
  },
];

const slice = createConfigSlice(info, {
  defaultStorage,
  stats: {
    set: {
      contextRange: [
        '우클릭 메뉴 호출 범위',
        { articleItem: '게시글', nickname: '닉네임' },
      ],
      hideUserAd: '이용자 광고 숨김',
      hideServiceNotice: '서비스 공지사항 숨김',
      hideNoPermission: '운영 관련(권한 없음) 숨김',
      muteAllEmot: '모든 아카콘 뮤트',
    },
    has: {
      user: ['뮤트한 이용자', ({ user }) => user.length > 0],
      keyword: ['뮤트한 키워드', ({ keyword }) => keyword.length > 0],
      channel: ['뮤트한 채널', ({ channel }) => channel.length > 0],
      // 하나씩 해제하면 빈 묶음이 남는다
      emoticon: [
        '뮤트한 아카콘',
        ({ emoticon }) =>
          Object.values(emoticon).some(
            ({ bundle, url }) => bundle?.length > 0 || url?.length > 0,
          ),
      ],
      // 해제해도 false인 설정이 남는다
      category: [
        '뮤트한 카테고리',
        ({ category }) =>
          Object.values(category).some((channel) =>
            Object.values(channel).some(
              (config) => config?.mutePreview || config?.muteArticle,
            ),
          ),
      ],
    },
  },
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
  migrations,
  reducers: {
    // 다른 탭에서 온 액션은 이 탭의 목록과 어긋나 있을 수 있다.
    $addUser(state, action) {
      if (state.storage.user.includes(action.payload)) return;
      state.storage.user.push(action.payload);
    },
    $removeUser(state, action) {
      state.storage.user = state.storage.user.filter(
        (user) => user !== action.payload,
      );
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
      const saved = state.storage.emoticon[id];

      // bundle과 url은 짝이라 따로 중복을 제거하면 순서가 어긋난다.
      // 예전 데이터는 두 배열의 길이가 다르거나 번호가 null, -1일 수 있다.
      const ids = new Set();
      const urls = new Set();
      const bundle = [];
      const url = [];
      [emoticon, saved].filter(Boolean).forEach((source) => {
        const length = Math.max(source.bundle.length, source.url.length);
        for (let i = 0; i < length; i += 1) {
          const emotId = source.bundle[i] ?? -1;
          const emotUrl = source.url[i] ?? '';
          const hasId = isEmoticonId(emotId);
          const duplicated = urls.has(emotUrl) || (hasId && ids.has(emotId));
          if (!duplicated && (hasId || emotUrl)) {
            bundle.push(emotId);
            url.push(emotUrl);
            if (hasId) ids.add(emotId);
            if (emotUrl) urls.add(emotUrl);
          }
        }
      });

      state.storage.emoticon[id] = { ...(saved ?? emoticon), bundle, url };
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

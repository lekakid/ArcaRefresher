import { FOREGROUND } from 'func/window';
import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  version: 1,
  // 모양
  avatar: true,
  showId: false,
  indicateMyComment: false,
  // 우클릭
  contextRange: 'nickname',
  openType: FOREGROUND,
};

const slice = createConfigSlice(info, {
  defaultStorage,
  stats: {
    set: {
      avatar: '이용자 아바타 표시',
      showId: '반고닉 이용자 고유아이디 표시',
      contextRange: [
        '호출 범위',
        { articleItem: '게시글', nickname: '닉네임' },
      ],
    },
    use: {
      profile: '사용자 정보',
      copyId: '멘션 아이디 복사',
      searchChannel: '채널 내 검색',
      searchAll: '종합속보 검색',
    },
  },
  sync: {},
});

export default slice.entry;

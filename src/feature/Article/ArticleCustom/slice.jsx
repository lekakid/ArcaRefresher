import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  version: 2,
  // 모양
  hideDefaultImage: false,
  resizeImage: 100,
  resizeVideo: 100,
  // 켜면 동영상에도 resizeImage를 쓴다. resizeVideo는 껐을 때 되돌리도록 남겨 둔다.
  linkMediaSize: false,
  // show: 표시, confirm: 재확인, hide: 숨김
  unvoteButton: 'show',
  // 동작
  blockMediaNewWindow: false,
  unmuteVideo: false,
  ignoreExternalLinkWarning: false,
  removeBlur: true,
  ignoreSpoilerFilter: false,
};

const migrations = [
  {
    from: 0,
    to: 2,
    since: '4.1.0',
    // 비추천 버튼 숨김과 비추천 방지를 합침. 숨긴 버튼은 누를 수 없으므로 숨김이 우선한다.
    migrate({ hideUnvote, ratedownGuard, ...storage }) {
      let unvoteButton = ratedownGuard ? 'confirm' : 'show';
      if (hideUnvote) unvoteButton = 'hide';
      return { ...storage, unvoteButton };
    },
  },
];

const slice = createConfigSlice(info, {
  defaultStorage,
  stats: {
    set: {
      ignoreSpoilerFilter: '스포일러 경고 무시',
      removeBlur: '블러 제거',
      ignoreExternalLinkWarning: '외부 링크 오픈 시 경고 무시',
    },
  },
  migrations,
  sync: {},
});

export default slice.entry;

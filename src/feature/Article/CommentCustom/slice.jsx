import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  version: 1,
  // 모양
  unfoldLongComment: false,
  modifiedIndicator: false,
  reverseComment: false,
  hideVoiceComment: false,
  // 동작
  foldComment: false,
  wideClickArea: true,
  alternativeSubmitKey: '',
};

const slice = createConfigSlice(info, {
  defaultStorage,
  stats: {
    set: {
      unfoldLongComment: '장문 댓글 바로보기',
      modifiedIndicator: '댓글 *수정됨 표시',
      reverseComment: '댓글 입력창을 가장 위로 올리기',
      hideVoiceComment: '음성 댓글 버튼 숨기기',
      foldComment: '댓글 접기',
      wideClickArea: '넓은 답글 버튼 사용',
    },
  },
  sync: {},
});

export default slice.entry;

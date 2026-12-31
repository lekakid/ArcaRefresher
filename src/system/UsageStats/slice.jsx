import createConfigSlice from 'store/createConfigSlice';

import info from './info';

const defaultStorage = {
  version: 1,

  // null이면 아직 답하지 않음
  send: null,
};

const { actions, entry } = createConfigSlice(info, {
  defaultStorage,
  // 다른 사람의 설정 파일을 가져와도 동의한 것이 되지 않게 한다
  portable: false,
  initialState: {
    // '보낼 내용' 창
    dialogOpen: false,
  },
  reducers: {
    openDialog(state) {
      state.dialogOpen = true;
    },
    closeDialog(state) {
      state.dialogOpen = false;
    },
  },
});

export const { $set, openDialog, closeDialog } = actions;

export default entry;

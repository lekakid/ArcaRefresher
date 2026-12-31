import createConfigSlice from 'store/createConfigSlice';

import info from './info';

const defaultStorage = {
  version: 1,

  // null이면 아직 답하지 않음
  receive: null,
  etag: '',
  notices: [],
  readIds: [],
};

const { actions, entry } = createConfigSlice(info, {
  defaultStorage,
  initialState: { dialogOpen: false },
  reducers: {
    $setNotices(state, action) {
      const { etag, notices } = action.payload;
      const ids = new Set(notices.map(({ id }) => id));
      state.storage.etag = etag;
      state.storage.notices = notices;
      state.storage.readIds = state.storage.readIds.filter((id) => ids.has(id));
    },
    $markRead(state, action) {
      const id = action.payload;
      if (!state.storage.readIds.includes(id)) state.storage.readIds.push(id);
    },
    openDialog(state) {
      state.dialogOpen = true;
    },
    closeDialog(state) {
      state.dialogOpen = false;
    },
  },
});

export const { $set, $setNotices, $markRead, openDialog, closeDialog } =
  actions;

export default entry;

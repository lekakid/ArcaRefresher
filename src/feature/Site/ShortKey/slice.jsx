import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  enabled: true,
  keyTable: [],
};

const slice = createConfigSlice(info, {
  defaultStorage,
  reducers: {
    $setKey(state, action) {
      const { action: updatedAction, key: updatedKey } = action.payload;
      const exist = state.storage.keyTable.findIndex(
        (t) => t.action === updatedAction,
      );
      if (exist > -1) {
        state.storage.keyTable[exist].key = updatedKey;
        return;
      }
      state.storage.keyTable.push(action.payload);
    },
    $resetKey(state, action) {
      const { action: updatedAction } = action.payload;
      const exist = state.storage.keyTable.findIndex(
        (t) => t.action === updatedAction,
      );
      if (exist > -1) {
        state.storage.keyTable.splice(exist, 1);
      }
    },
    $resetKeyMap(state) {
      state.storage.keyTable = [];
    },
  },
});

export const { $setKey, $resetKey, $resetKeyMap } = slice.actions;

export default slice.entry;

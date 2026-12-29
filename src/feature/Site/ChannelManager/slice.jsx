import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  enabled: false,
  groupList: [],
  channelInfoTable: {},
};

const slice = createConfigSlice(info, {
  defaultStorage,
  initialState: {
    navChannelInfo: {
      subs: [],
      main: [],
    },
  },
  reducers: {
    $addGroup(state, action) {
      const { name } = action.payload;
      if (state.storage.groupList.includes(name)) return;

      state.storage.groupList.push(name);
      state.storage.groupList = state.storage.groupList.sort();
    },
    $renameGroup(state, action) {
      const { prev, next } = action.payload;
      const index = state.storage.groupList.indexOf(prev);
      if (index === -1) return; // ?

      if (state.storage.groupList.includes(next))
        state.storage.groupList.splice(index, 1);
      else state.storage.groupList.splice(index, 1, next);
      state.storage.channelInfoTable = Object.fromEntries(
        Object.entries(state.storage.channelInfoTable).map(
          ([channel, data]) => {
            const cIndex = data.groups.indexOf(prev);
            if (cIndex === -1) return [channel, data];

            if (data.groups.includes(next)) data.groups.splice(cIndex, 1);
            else data.groups.splice(cIndex, 1, next);
            return [channel, data];
          },
        ),
      );
    },
    $removeGroup(state, action) {
      const { name } = action.payload;
      state.storage.groupList = state.storage.groupList.filter(
        (f) => f !== name,
      );
      state.storage.channelInfoTable = Object.fromEntries(
        Object.entries(state.storage.channelInfoTable).map(
          ([channel, data]) => {
            const updatedGroups = data.groups.filter((t) => t !== name);
            return [channel, { ...data, groups: updatedGroups }];
          },
        ),
      );
    },
    $setChannelInfo(state, action) {
      const { id, info } = action.payload;
      state.storage.channelInfoTable[id] = info;
    },
    setNavChannelInfo(state, action) {
      state.navChannelInfo = action.payload;
    },
  },
});

export const {
  $addGroup,
  $renameGroup,
  $removeGroup,
  $setChannelInfo,
  setNavChannelInfo,
} = slice.actions;

export default slice.entry;

import createConfigSlice from 'store/createConfigSlice';
import { map, record, set } from 'store/sync/rules';
import info from './info';

const defaultStorage = {
  enabled: false,
  groupList: [],
  channelInfoTable: {},
};

/** 저장된 정보가 없는 채널의 기본값 */
export const defaultChannelInfo = { memo: '', groups: [], best: false, cut: 0 };

// 병합으로 사라진 그룹을 채널에서도 뺀다.
function normalize(storage) {
  const groupList = new Set(storage.groupList);
  const channelInfoTable = Object.fromEntries(
    Object.entries(storage.channelInfoTable)
      .filter(([, data]) => data && typeof data === 'object')
      .map(([channel, data]) => {
        const groups = Array.isArray(data.groups) ? data.groups : [];
        return [
          channel,
          { ...data, groups: groups.filter((name) => groupList.has(name)) },
        ];
      }),
  );

  return { ...storage, channelInfoTable };
}

const slice = createConfigSlice(info, {
  defaultStorage,
  stats: {
    set: { enabled: '사용' },
  },
  sync: {
    rules: {
      groupList: set,
      channelInfoTable: map(record({ groups: set })),
    },
    normalize,
  },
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
    $setGroupOrder(state, action) {
      const { order } = action.payload;
      const { groupList } = state.storage;
      // 다른 탭에서 추가하거나 지운 그룹이 있어도 목록 자체는 바뀌지 않게 함
      const known = order.filter((name) => groupList.includes(name));
      const rest = groupList.filter((name) => !known.includes(name));
      state.storage.groupList = [...known, ...rest];
    },
    $addChannelsToGroup(state, action) {
      const { ids, name } = action.payload;
      if (!state.storage.groupList.includes(name)) return;

      const { channelInfoTable } = state.storage;
      ids.forEach((id) => {
        const data = { ...defaultChannelInfo, ...channelInfoTable[id] };
        if (data.groups.includes(name)) return;
        channelInfoTable[id] = { ...data, groups: [...data.groups, name] };
      });
    },
    // name이 없으면 모든 그룹에서 뺌
    $removeChannelsFromGroup(state, action) {
      const { ids, name } = action.payload;
      const { channelInfoTable } = state.storage;
      ids.forEach((id) => {
        const data = channelInfoTable[id];
        if (!data) return;
        data.groups = name ? data.groups.filter((g) => g !== name) : [];
      });
    },
    // 바꿀 값만 받음 (memo, best, cut)
    $updateChannelInfo(state, action) {
      const { id, changes } = action.payload;
      const { channelInfoTable } = state.storage;
      channelInfoTable[id] = {
        ...defaultChannelInfo,
        ...channelInfoTable[id],
        ...changes,
      };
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
  $setGroupOrder,
  $addChannelsToGroup,
  $removeChannelsFromGroup,
  $updateChannelInfo,
  setNavChannelInfo,
} = slice.actions;

export default slice.entry;

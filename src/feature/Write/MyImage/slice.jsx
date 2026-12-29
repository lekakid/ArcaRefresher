import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  version: 1,
  enabled: true,
  forceLoad: false,
  firstLoad: true,
  imgList: { _shared_: [] },
};

function formatUpdater(storage, defaultValue) {
  if (!storage) return defaultValue;

  // version 0 => 1
  const version = storage?.version || 0;

  switch (version) {
    case 0: {
      const imgList = Object.fromEntries(
        Object.entries(storage.imgList).map(([channelKey, images]) => [
          channelKey,
          images.map((url) => ({ url, memo: '' })),
        ]),
      );

      const updateStorage = { ...storage };
      updateStorage.imgList = imgList;
      updateStorage.version = 1;
      return updateStorage;
    }
    default:
      console.warn('지원하지 않는 버전 데이터입니다.', storage);
      return defaultValue;
  }
}

const slice = createConfigSlice(info, {
  defaultStorage,
  updater: formatUpdater,
  reducers: {
    $addImage(state, action) {
      const { folder, image } = action.payload;
      state.storage.imgList[folder].push(image);
    },
    $removeImage(state, action) {
      const { folder, image } = action.payload;
      state.storage.imgList[folder] = state.storage.imgList[folder].filter(
        (i) => i.url !== image.url,
      );
    },
    $addFolder(state, action) {
      const folder = action.payload;
      // 다른 탭에서 이미 만든 폴더면 비우지 않고 그대로 둠
      if (Object.hasOwn(state.storage.imgList, folder)) return;
      state.storage.imgList[folder] = [];
    },
    $removeFolder(state, action) {
      const folder = action.payload;
      delete state.storage.imgList[folder];
    },
    $setFolderData(state, action) {
      const { folder, list } = action.payload;
      state.storage.imgList[folder] = list;
    },
  },
});

export const {
  $set,
  $addImage,
  $removeImage,
  $addFolder,
  $removeFolder,
  $setFolderData,
} = slice.actions;

export default slice.entry;

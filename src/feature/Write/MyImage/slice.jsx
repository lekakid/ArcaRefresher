import createConfigSlice from 'store/createConfigSlice';
import { list, map, set } from 'store/sync/rules';
import info from './info';
import sortFolders from './sortFolders';

const defaultStorage = {
  version: 1,
  enabled: true,
  forceLoad: false,
  firstLoad: true,
  imgList: { _shared_: [] },
  // 폴더 순서. 객체 키는 숫자 이름이 앞으로 정렬되어 따로 저장
  folderOrder: [],
  // 채널 폴더로 체크한 폴더 이름. 화면에 채널 이름과 아이콘으로 보여준다.
  channelFolders: [],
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

// 병합으로 사라진 폴더를 가리키는 이름을 지우고, 공용 폴더를 항상 남긴다.
function normalize(storage) {
  const imgList = Object.fromEntries([
    ['_shared_', []],
    ...Object.entries(storage.imgList).filter(([, images]) =>
      Array.isArray(images),
    ),
  ]);
  const exists = (name) => Object.hasOwn(imgList, name);

  return {
    ...storage,
    imgList,
    folderOrder: storage.folderOrder.filter(exists),
    channelFolders: storage.channelFolders.filter(exists),
  };
}

const slice = createConfigSlice(info, {
  defaultStorage,
  stats: {
    set: { enabled: '사용' },
    has: {
      image: [
        '저장한 자짤',
        ({ imgList }) =>
          Object.values(imgList).some((images) => images.length > 0),
      ],
      folder: [
        '직접 만든 폴더',
        ({ imgList, channelFolders }) =>
          Object.keys(imgList).some(
            (name) => name !== '_shared_' && !channelFolders.includes(name),
          ),
      ],
      channelFolder: [
        '채널 폴더',
        ({ imgList, channelFolders }) =>
          channelFolders.some((name) => Object.hasOwn(imgList, name)),
      ],
    },
  },
  sync: {
    exclude: ['firstLoad'],
    rules: {
      imgList: map(list('url')),
      folderOrder: set,
      channelFolders: set,
    },
    normalize,
  },
  updater: formatUpdater,
  initialState: { galleryOpen: false },
  reducers: {
    setGalleryOpen(state, action) {
      state.galleryOpen = action.payload;
    },
    $addImage(state, action) {
      const { folder, image } = action.payload;
      const list = state.storage.imgList[folder];
      // 다른 탭에서 삭제한 폴더이거나 이미 있는 자짤이면 무시
      if (!list || list.some((i) => i.url === image.url)) return;
      list.push(image);
    },
    // 출처 게시물을 모르는 항목만 채움. replace면 있던 출처도 바꿈
    $setSource(state, action) {
      const { url, source, replace = false } = action.payload;
      Object.values(state.storage.imgList)
        .flat()
        .filter((item) => item.url === url && (replace || !item.source))
        .forEach((item) => {
          item.source = source;
        });
    },
    // 같은 자짤은 모든 폴더에서 메모를 함께 바꿈
    $setMemo(state, action) {
      const { url, memo } = action.payload;
      Object.values(state.storage.imgList)
        .flat()
        .filter((item) => item.url === url)
        .forEach((item) => {
          item.memo = memo;
        });
    },
    $removeImage(state, action) {
      const { folder, image } = action.payload;
      state.storage.imgList[folder] = state.storage.imgList[folder].filter(
        (i) => i.url !== image.url,
      );
    },
    $addFolder(state, action) {
      const folder = action.payload;
      const { imgList, folderOrder } = state.storage;
      // 다른 탭에서 이미 만든 폴더면 비우지 않고 그대로 둠
      if (Object.hasOwn(imgList, folder)) return;
      // 숫자 이름이어도 맨 뒤에 추가
      state.storage.folderOrder = [
        ...sortFolders(imgList, folderOrder),
        folder,
      ];
      imgList[folder] = [];
    },
    $setChannelFolder(state, action) {
      const { folder, enabled } = action.payload;
      const { imgList, channelFolders } = state.storage;
      // 다른 탭에서 지운 폴더와 공용 폴더는 무시
      if (folder === '_shared_' || !Object.hasOwn(imgList, folder)) return;
      const others = channelFolders.filter((name) => name !== folder);
      state.storage.channelFolders = enabled ? [...others, folder] : others;
    },
    // 자짤과 폴더 순서는 두고 이름만 바꿈
    $renameFolder(state, action) {
      const { folder, name } = action.payload;
      const { imgList, folderOrder } = state.storage;
      // 다른 탭에서 지웠거나 이미 있는 이름이면 무시
      if (folder === '_shared_' || !Object.hasOwn(imgList, folder)) return;
      if (Object.hasOwn(imgList, name)) return;
      state.storage.folderOrder = sortFolders(imgList, folderOrder).map(
        (key) => (key === folder ? name : key),
      );
      state.storage.channelFolders = state.storage.channelFolders.map((key) =>
        key === folder ? name : key,
      );
      state.storage.imgList = Object.fromEntries(
        Object.entries(imgList).map(([key, list]) => [
          key === folder ? name : key,
          list,
        ]),
      );
    },
    $removeFolder(state, action) {
      const folder = action.payload;
      delete state.storage.imgList[folder];
      state.storage.folderOrder = state.storage.folderOrder.filter(
        (name) => name !== folder,
      );
      state.storage.channelFolders = state.storage.channelFolders.filter(
        (name) => name !== folder,
      );
    },
    $setFolderOrder(state, action) {
      state.storage.folderOrder = action.payload;
    },
    $setFolderData(state, action) {
      const { folder, list } = action.payload;
      state.storage.imgList[folder] = list;
    },
  },
});

export const {
  $set,
  setGalleryOpen,
  $addImage,
  $setSource,
  $setMemo,
  $removeImage,
  $addFolder,
  $setChannelFolder,
  $renameFolder,
  $removeFolder,
  $setFolderOrder,
  $setFolderData,
} = slice.actions;

export default slice.entry;

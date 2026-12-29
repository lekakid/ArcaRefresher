/**
 * 저장된 순서대로 폴더 이름을 정렬한다. 공용 폴더는 항상 맨 앞에 두고,
 * 순서에 없는 폴더는 뒤에 붙인다. 순서에만 남은 이름은 무시한다.
 */
export default function sortFolders(imgList, folderOrder) {
  return [
    ...new Set(['_shared_', ...folderOrder, ...Object.keys(imgList)]),
  ].filter((name) => Object.hasOwn(imgList, name));
}

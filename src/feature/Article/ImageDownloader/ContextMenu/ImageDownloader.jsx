import { useMemo } from 'react';
import { useSelector, useStore } from 'react-redux';
import AssignmentIcon from '@mui/icons-material/Assignment';
import GetAppIcon from '@mui/icons-material/GetApp';
import ImageIcon from '@mui/icons-material/Image';

import { ARTICLE_GIFS, ARTICLE_IMAGES } from 'constants/selector';
import { ContextMenuItem } from 'core/ContextMenu/components';
import { useContextMenu } from 'core/ContextMenu/hooks';
import { useContent } from 'core/ContentCollector';

import ImageInfo from '../func/ImageInfo';
import format from '../func/format';
import { enqueueImage } from '../func/saveQueue';
import { selectCopying, selectDownloadBusy } from '../slice';
import info from '../info';

const ZIP_NOTE = ' (ZIP 받는 중)';

function ImageDownloader() {
  const store = useStore();
  const zipBusy = useSelector(selectDownloadBusy);
  const copying = useSelector(selectCopying);
  const contentInfo = useContent();
  const { contextMenuEnabled, downloadOrigin, originToClipboard, fileName } =
    useSelector((state) => state[info.id].storage);

  const target = useContextMenu(
    contextMenuEnabled ? `${ARTICLE_IMAGES}, ${ARTICLE_GIFS}` : null,
  );

  const data = useMemo(() => {
    if (!target) return null;

    return new ImageInfo(target);
  }, [target]);

  // 클립보드 쓰기는 사용자 동작 안에서 호출해야 하므로 비동기 작업을 앞에 두지 않는다.
  const handleClipboard = () => {
    const { container, url, orig, thumb, ext } = data;

    enqueueImage(store, {
      kind: 'copy',
      path: url.pathname,
      element: container,
      url: originToClipboard && ext !== 'gif' ? orig : thumb,
    });
  };

  const handleDownload = () => {
    const { container, url, orig, ext, name } = data;
    const isGif = ext === 'gif';

    enqueueImage(store, {
      kind: 'save',
      path: url.pathname,
      element: container,
      url: downloadOrigin || isGif ? orig : url,
      // 누른 시점의 설정과 게시물 정보로 이름을 정한다.
      getFileName: () =>
        `${format(fileName, { content: contentInfo, name })}.${ext}`,
    });
  };

  const handleCopyURL = () => {
    navigator.clipboard.writeText(data.orig);
  };

  if (!data) return null;

  let copyNote = copying ? ' (복사 중)' : '';
  if (zipBusy) copyNote = ZIP_NOTE;

  return (
    <>
      <ContextMenuItem
        icon={<AssignmentIcon />}
        primary={`클립보드로 복사${copyNote}`}
        usage={[info.id, 'copy']}
        shortKey="KeyC"
        disabled={zipBusy || copying}
        onClick={handleClipboard}
      />
      <ContextMenuItem
        icon={<GetAppIcon />}
        primary={zipBusy ? `이미지 저장${ZIP_NOTE}` : '이미지 저장'}
        usage={[info.id, 'save']}
        shortKey="KeyS"
        disabled={zipBusy}
        onClick={handleDownload}
      />
      <ContextMenuItem
        icon={<ImageIcon />}
        primary="이미지 주소 복사"
        usage={[info.id, 'copyUrl']}
        shortKey="KeyD"
        onClick={handleCopyURL}
      />
    </>
  );
}

export default ImageDownloader;

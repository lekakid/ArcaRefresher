import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import AssignmentIcon from '@mui/icons-material/Assignment';
import GetAppIcon from '@mui/icons-material/GetApp';
import ImageIcon from '@mui/icons-material/Image';

import { ARTICLE_GIFS, ARTICLE_IMAGES } from 'constants/selector';
import { ContextMenuItem } from 'core/ContextMenu/component';
import { useContextMenu } from 'core/ContextMenu/hooks';
import { useSnackbarAlert } from 'core/SnackbarAlert';
import { useContent } from 'core/ContentCollector';
import { saveBlob } from 'func/download';
import { downloadBlob } from 'func/http';

import { convertToPng } from 'func/image';
import { ImageInfo } from '../Model';
import { createUrlRefresher, format } from '../Util';
import info from '../info';

function ImageDownloader() {
  const setSnack = useSnackbarAlert();

  const contentInfo = useContent();
  const { contextMenuEnabled, originToClipboard, fileName } = useSelector(
    (state) => state[info.id].storage,
  );

  const target = useContextMenu(
    contextMenuEnabled ? `${ARTICLE_IMAGES}, ${ARTICLE_GIFS}` : null,
  );

  const data = useMemo(() => {
    if (!target) return null;

    return new ImageInfo(target);
  }, [target]);

  const handleClipboard = () => {
    (async () => {
      const { orig, thumb, ext } = data;

      try {
        setSnack({ msg: '이미지를 다운로드 중...' });

        const isGif = ext === 'gif';
        const url = originToClipboard && !isGif ? orig : thumb;
        const response = await downloadBlob(url, {
          refreshUrl: createUrlRefresher().refresh,
        });
        const blob = await convertToPng(response);

        await navigator.clipboard.write([
          new ClipboardItem({
            [blob.type]: blob,
          }),
        ]);
        setSnack({
          msg: '클립보드에 이미지가 복사되었습니다.',
          time: 3000,
        });
      } catch (error) {
        console.warn('다운로드 실패', orig, error);
        setSnack({
          msg: '이미지 다운로드에 실패했습니다.',
          time: 3000,
        });
      }
    })();
  };

  const handleDownload = () => {
    (async () => {
      const { orig, ext, name: uploadName } = data;

      try {
        setSnack({ msg: '이미지를 다운로드 중...' });

        const blob = await downloadBlob(orig, {
          refreshUrl: createUrlRefresher().refresh,
        });

        const name = format(fileName, {
          content: contentInfo,
          name: uploadName,
        });
        saveBlob(blob, `${name}.${ext}`);
        setSnack();
      } catch (error) {
        console.warn(`[ImageDownload] ${uploadName} 다운로드 실패`, error);
        setSnack({
          msg: '이미지 다운로드에 실패했습니다.',
          time: 3000,
        });
      }
    })();
  };

  const handleCopyURL = () => {
    navigator.clipboard.writeText(data.orig);
  };

  if (!data) return null;
  return (
    <>
      <ContextMenuItem
        icon={<AssignmentIcon />}
        primary="클립보드로 복사"
        shortKey="KeyC"
        onClick={handleClipboard}
      />
      <ContextMenuItem
        icon={<GetAppIcon />}
        primary="이미지 저장"
        shortKey="KeyS"
        onClick={handleDownload}
      />
      <ContextMenuItem
        icon={<ImageIcon />}
        primary="이미지 주소 복사"
        shortKey="KeyD"
        onClick={handleCopyURL}
      />
    </>
  );
}

export default ImageDownloader;

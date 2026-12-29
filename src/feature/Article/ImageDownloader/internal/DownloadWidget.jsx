import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import PropTypes from 'prop-types';
import { downloadZip } from 'client-zip';

import { useSnackbarAlert } from 'core/SnackbarAlert';
import { useContent } from 'core/ContentCollector';
import { saveStream } from 'func/download';
import { downloadBlob } from 'func/http';

import { format } from '../Util';
import info from '../info';

function DownloadWidget({ infoList, onDownloadStart }) {
  const contentInfo = useContent();
  const {
    // 동작 설정
    downloadOrigin,
    // 파일 포맷
    startWithZero,
    zipImageName,
    zipName,
    zipExtension,
  } = useSelector((state) => state[info.id].storage);
  const setSnack = useSnackbarAlert();

  useEffect(() => {
    if (infoList.length === 0) return;

    // 목록을 먼저 비워 effect가 다시 실행돼도 중복 다운로드되지 않게 한다.
    onDownloadStart();

    const confirm = (event) => {
      event.preventDefault();
      const message =
        '지금 창을 닫으면 다운로드가 중단됩니다. 계속하시겠습니까?';
      event.returnValue = message;
      return message;
    };

    // 받지 못한 이미지 수
    let failCount = 0;

    // 다운로드 스트림 제너레이터 선언
    async function* entries() {
      // 파일명 중복 시 끝에 숫자 붙이는 용도
      const dupCount = {};

      // 다운로드 시작
      for (let i = 0; i < infoList.length; i += 1) {
        const info = infoList[i];
        const { url, orig, ext, name } = info;

        let imageName = format(zipImageName, {
          content: contentInfo,
          index: startWithZero ? i : i + 1,
          name,
        });
        imageName =
          dupCount[imageName] > 0
            ? `${imageName}(${dupCount[imageName]})`
            : imageName;
        dupCount[imageName] = (dupCount[imageName] || 0) + 1;
        const isGif = ext === 'gif';

        let blob;
        try {
          const targetUrl = downloadOrigin || isGif ? orig : url;
          blob = await downloadBlob(targetUrl);
        } catch (error) {
          console.warn('[ImageDownloader] 이미지를 받지 못했습니다.', error);
          failCount += 1;
          continue;
        }

        yield { name: `${imageName}.${ext}`, input: blob };
      }

      // 빈 ZIP이 저장되지 않도록 스트림을 중단한다.
      if (failCount === infoList.length) {
        throw new Error('받은 이미지가 없습니다.');
      }
    }

    (async () => {
      // 페이지 이탈 방지
      window.addEventListener('beforeunload', confirm);
      setSnack({ msg: '이미지를 모으는 중입니다...' });

      try {
        const zipFileName = format(zipName, { content: contentInfo });
        await saveStream(
          downloadZip(entries()).body,
          `${zipFileName}.${zipExtension}`,
        );
        if (failCount > 0) {
          setSnack({
            msg: `이미지 ${failCount}장을 받지 못했습니다.`,
            time: 5000,
          });
        } else {
          setSnack();
        }
      } catch (error) {
        console.warn('[ImageDownloader] 다운로드가 중단되었습니다.', error);
        setSnack({ msg: '이미지 다운로드에 실패했습니다.', time: 3000 });
      } finally {
        // 페이지 이탈 방지 해제
        window.removeEventListener('beforeunload', confirm);
      }
    })();
  }, [
    infoList,
    downloadOrigin,
    startWithZero,
    zipExtension,
    zipImageName,
    zipName,
    contentInfo,
    onDownloadStart,
    setSnack,
  ]);

  return null;
}

DownloadWidget.propTypes = {
  infoList: PropTypes.array,
  onDownloadStart: PropTypes.func,
};

export default DownloadWidget;

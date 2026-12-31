import { useEffect } from 'react';
import { useDispatch, useSelector, useStore } from 'react-redux';
import PropTypes from 'prop-types';
import { downloadZip } from 'client-zip';

import { useContent } from 'core/ContentCollector';
import { downloadBlob } from 'func/download';
import { saveStream } from 'func/file';
import { createUrlRefresher } from 'func/imageUrl';

import format from '../func/format';
import {
  selectCopying,
  selectDownloadBusy,
  selectSaving,
  setDownloadStatus,
  startDownload,
  updateDownloadItem,
} from '../slice';
import info from '../info';

// 진행률을 스토어에 반영하는 최소 간격
const PROGRESS_INTERVAL = 100;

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
  const dispatch = useDispatch();
  const store = useStore();

  useEffect(() => {
    if (infoList.length === 0) return;

    // 목록을 먼저 비워 effect가 다시 실행돼도 중복 다운로드되지 않게 한다.
    onDownloadStart();

    // 다운로드는 동시에 하나만 하고, 우클릭 저장, 복사와 겹치지 않는다.
    const state = store.getState();
    if (
      selectDownloadBusy(state) ||
      selectSaving(state) ||
      selectCopying(state)
    ) {
      return;
    }

    let fileName = `.${zipExtension}`;
    let formatError = null;
    try {
      const zipFileName = format(zipName, { content: contentInfo });
      fileName = `${zipFileName}.${zipExtension}`;
    } catch (error) {
      formatError = error;
    }
    dispatch(
      startDownload({
        fileName,
        thumbs: infoList.map(({ thumb }) => String(thumb)),
      }),
    );

    // 저장이 끝나거나 중단된 뒤에 남은 작업이 다음 다운로드의 상태를 바꾸지 않게 한다.
    let finished = false;
    const update = (action) => {
      if (!finished) dispatch(action);
    };

    const confirm = (event) => {
      event.preventDefault();
      const message =
        '지금 창을 닫으면 다운로드가 중단됩니다. 계속하시겠습니까?';
      event.returnValue = message;
      return message;
    };

    // 받지 못한 이미지 수
    let failCount = 0;

    // 만료된 주소의 새 서명을 이번 다운로드의 모든 이미지가 함께 쓴다.
    const refresher = createUrlRefresher();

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

        let lastUpdate = 0;
        let lastRetrying = false;
        const onProgress = ({ loaded, total, retrying }) => {
          const now = Date.now();
          if (
            retrying === lastRetrying &&
            now - lastUpdate < PROGRESS_INTERVAL
          ) {
            return;
          }
          lastUpdate = now;
          lastRetrying = retrying;
          const status = retrying ? 'retry' : 'get';
          update(updateDownloadItem({ index: i, status, loaded, total }));
        };

        // 모든 이미지를 처리하면 저장 단계로 넘어간다.
        const startSaving = () => {
          if (i === infoList.length - 1 && failCount < infoList.length) {
            update(setDownloadStatus('saving'));
          }
        };

        let blob;
        try {
          const targetUrl = downloadOrigin || isGif ? orig : url;
          update(updateDownloadItem({ index: i, status: 'get' }));
          blob = await downloadBlob(refresher.apply(targetUrl), {
            onProgress,
            refreshUrl: refresher.refresh,
          });
        } catch (error) {
          console.warn('[ImageDownloader] 이미지를 받지 못했습니다.', error);
          failCount += 1;
          update(updateDownloadItem({ index: i, status: 'fail' }));
          startSaving();
          continue;
        }

        const { size } = blob;
        update(
          updateDownloadItem({
            index: i,
            status: 'ok',
            loaded: size,
            total: size,
          }),
        );
        startSaving();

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

      try {
        if (formatError) throw formatError;
        await saveStream(downloadZip(entries()).body, fileName);
        update(setDownloadStatus('done'));
      } catch (error) {
        console.warn('[ImageDownloader] 다운로드가 중단되었습니다.', error);
        update(setDownloadStatus('failed'));
      } finally {
        finished = true;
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
    dispatch,
    store,
  ]);

  return null;
}

DownloadWidget.propTypes = {
  infoList: PropTypes.array,
  onDownloadStart: PropTypes.func,
};

export default DownloadWidget;

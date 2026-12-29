import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import ImageSearchIcon from '@mui/icons-material/ImageSearch';
import PhotoLibraryIcon from '@mui/icons-material/PhotoLibrary';

import { ARTICLE_IMAGES } from 'constants/selector';
import { ContextMenuItem } from 'core/ContextMenu/component';
import { useContextMenu } from 'core/ContextMenu/hooks';
import { useSnackbarAlert } from 'core/SnackbarAlert';
import { request } from 'func/http';
import { open } from 'func/window';

import { convertToPng } from 'func/image';
import info from '../info';

const ERROR_MSG =
  '오류가 발생했습니다. 개발자 도구(F12)의 콘솔 창을 확인 바랍니다.';

async function openWithForm(
  searchUrl,
  { inputSelector = 'input', imageUrl, blob },
) {
  if (!searchUrl) throw Error('검색 사이트 지정 안됨');

  const targetUrl = new URL(searchUrl);

  // 사이트 검색 input 추출
  const inputList = await request(targetUrl.origin, {
    responseType: 'document',
  }).then(({ response }) => [...response.querySelectorAll(inputSelector)]);

  // 폼 생성
  const form = document.createElement('form');
  form.style.position = 'absolute';
  form.style.left = '-9999px';

  // 전송 설정
  form.method = 'POST';
  form.action = targetUrl;
  form.enctype = 'multipart/form-data';
  form.target = '_blank';

  for (const input of inputList) {
    // 파일 첨부
    if (blob && input.type === 'file') {
      const convertedBlob = await convertToPng(blob);
      const type = convertedBlob.type;
      const ext = type.split('/')[1];
      const file = new File([convertedBlob], `image.${ext}`, { type });

      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(file);
      input.files = dataTransfer.files;
    }

    // URL 입력
    if (imageUrl && input.type === 'url') {
      input.value = imageUrl;
    }

    form.append(input);
  }

  document.body.append(form);
  form.submit();
  form.remove();
}

function ImageSearch() {
  const setSnack = useSnackbarAlert();

  const {
    // 동작
    contextMenuEnabled,
    openType,
    searchBySource,
    searchGoogleMethod,
    // 사이트
    showGoogle,
    showYandex,
    showSauceNao,
    showIqdb,
    showAscii2D,
    showTraceMoe,
    showImgOps,
    showTinEye,
  } = useSelector((state) => state[info.id].storage);

  const target = useContextMenu(contextMenuEnabled ? ARTICLE_IMAGES : null);

  const data = useMemo(() => {
    if (!target) return null;

    return `${target.src}${searchBySource ? '&type=orig' : ''}`;
  }, [target, searchBySource]);

  const handleGoogle = () => {
    if (!showGoogle) return;

    const url = {
      lens: 'https://lens.google.com/uploadbyurl?hl=ko&re=df&st=1668437351496&ep=gsbubu&url=',
      source: 'https://www.google.com/searchbyimage?client=app&image_url=',
    };
    open(`${url[searchGoogleMethod]}${encodeURIComponent(data)}`, openType);
  };

  const handleYandex = () => {
    if (!showYandex) return;

    open(
      `https://yandex.com/images/search?rpt=imageview&url=${encodeURIComponent(
        data,
      )}`,
      openType,
    );
  };

  const handleSauceNao = () => {
    if (!showSauceNao) return;

    (async () => {
      try {
        setSnack({ msg: 'SauceNao에서 검색 중...' });
        const blob = await request(data, {
          responseType: 'blob',
        }).then(({ response }) => response);

        if (blob.size > 15728640) {
          setSnack({
            msg: '업로드 용량 제한(15MB)을 초과했습니다.',
            time: 3000,
          });
          return;
        }

        await openWithForm('https://saucenao.com/search.php', { blob });
        setSnack();
      } catch (error) {
        setSnack({
          msg: ERROR_MSG,
          time: 3000,
        });
        console.error(error);
      }
    })();
  };

  const handleIqdb = () => {
    if (!showIqdb) return;

    (async () => {
      try {
        setSnack({ msg: 'IQDB에서 검색 중...' });
        const blob = await request(data, {
          responseType: 'blob',
        }).then(({ response }) => response);

        if (blob.size > 8388608) {
          setSnack({
            msg: '업로드 용량 제한(8MB)을 초과했습니다.',
            time: 3000,
          });
          return;
        }

        await openWithForm('https://iqdb.org/', { blob });
        setSnack();
      } catch (error) {
        setSnack({
          msg: ERROR_MSG,
          time: 3000,
        });
        console.error(error);
      }
    })();
  };

  const handleAscii2D = () => {
    if (!showAscii2D) return;

    (async () => {
      try {
        setSnack({ msg: 'Ascii2D에서 검색 중...' });

        await openWithForm('https://ascii2d.net/search/uri', {
          imageUrl: data,
          inputSelector: 'form:not(#file_upload) input',
        });
        setSnack();
      } catch (error) {
        setSnack({
          msg: ERROR_MSG,
          time: 3000,
        });
        console.error(error);
      }
    })();
  };

  const handleTraceMoe = () => {
    if (!showTraceMoe) return;

    open(`https://trace.moe/?url=${encodeURIComponent(data)}`, openType);
  };

  const handleImgOps = () => {
    if (!showImgOps) return;

    open(`https://imgops.com/${data}`, openType);
  };

  const handleTinEye = () => {
    if (!showTinEye) return;

    open(`https://tineye.com/search?url=${encodeURIComponent(data)}`, openType);
  };

  const handleAllOpen = () => {
    handleGoogle();
    handleYandex();
    handleSauceNao();
    handleIqdb();
    handleAscii2D();
    handleTraceMoe();
    handleImgOps();
    handleTinEye();
  };

  if (!data) return null;
  return (
    <>
      <ContextMenuItem
        icon={<PhotoLibraryIcon />}
        primary="모든 사이트로 검색"
        onClick={handleAllOpen}
      />
      {showGoogle && (
        <ContextMenuItem
          icon={<ImageSearchIcon />}
          primary="Google 검색"
          onClick={handleGoogle}
        />
      )}
      {showYandex && (
        <ContextMenuItem
          icon={<ImageSearchIcon />}
          primary="Yandex 검색"
          onClick={handleYandex}
        />
      )}
      {showSauceNao && (
        <ContextMenuItem
          icon={<ImageSearchIcon />}
          primary="SauceNao 검색"
          onClick={handleSauceNao}
        />
      )}
      {showIqdb && (
        <ContextMenuItem
          icon={<ImageSearchIcon />}
          primary="IQDB 검색"
          onClick={handleIqdb}
        />
      )}
      {showAscii2D && (
        <ContextMenuItem
          icon={<ImageSearchIcon />}
          primary="Ascii2D 검색"
          onClick={handleAscii2D}
        />
      )}
      {showTraceMoe && (
        <ContextMenuItem
          icon={<ImageSearchIcon />}
          primary="TraceMoe 검색"
          onClick={handleTraceMoe}
        />
      )}
      {showImgOps && (
        <ContextMenuItem
          icon={<ImageSearchIcon />}
          primary="ImgOps 검색"
          onClick={handleImgOps}
        />
      )}
      {showTinEye && (
        <ContextMenuItem
          icon={<ImageSearchIcon />}
          primary="TinEye 검색"
          onClick={handleTinEye}
        />
      )}
    </>
  );
}

export default ImageSearch;

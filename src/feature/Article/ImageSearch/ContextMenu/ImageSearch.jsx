import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import ImageSearchIcon from '@mui/icons-material/ImageSearch';
import PhotoLibraryIcon from '@mui/icons-material/PhotoLibrary';

import { ARTICLE_IMAGES } from 'constants/selector';
import { ContextMenuItem } from 'core/ContextMenu/component';
import { useContextMenu } from 'core/ContextMenu/hooks';
import { useSnackbarAlert } from 'core/SnackbarAlert';
import { releaseDocument } from 'func/dom';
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
  }).then(({ response }) => {
    releaseDocument(response);
    return [...response.querySelectorAll(inputSelector)];
  });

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

  // 단축키 번호는 메뉴에 보이는 순서대로 매긴다.
  const sites = [
    { visible: showGoogle, label: 'Google', handler: handleGoogle },
    { visible: showYandex, label: 'Yandex', handler: handleYandex },
    { visible: showSauceNao, label: 'SauceNao', handler: handleSauceNao },
    { visible: showIqdb, label: 'IQDB', handler: handleIqdb },
    { visible: showAscii2D, label: 'Ascii2D', handler: handleAscii2D },
    { visible: showTraceMoe, label: 'TraceMoe', handler: handleTraceMoe },
    { visible: showImgOps, label: 'ImgOps', handler: handleImgOps },
    { visible: showTinEye, label: 'TinEye', handler: handleTinEye },
  ].filter(({ visible }) => visible);

  if (!data) return null;
  return (
    <>
      <ContextMenuItem
        icon={<PhotoLibraryIcon />}
        primary="모든 사이트로 검색"
        shortKey="KeyA"
        onClick={handleAllOpen}
      />
      {sites.map(({ label, handler }, index) => (
        <ContextMenuItem
          key={label}
          icon={<ImageSearchIcon />}
          primary={`${label} 검색`}
          shortKey={`Digit${index + 1}`}
          onClick={handler}
        />
      ))}
    </>
  );
}

export default ImageSearch;

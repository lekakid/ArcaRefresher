import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import ImageSearchIcon from '@mui/icons-material/ImageSearch';
import PhotoLibraryIcon from '@mui/icons-material/PhotoLibrary';

import { ARTICLE_IMAGES } from 'constants/selector';
import { ContextMenuItem } from 'core/ContextMenu/component';
import { useContextMenu } from 'core/ContextMenu/hooks';
import { useSnackbarAlert } from 'core/SnackbarAlert';
import { open } from 'func/window';

import info from '../info';
import {
  SearchError,
  createFileLoader,
  getImageUrl,
  openWithForm,
} from './search';

const ERROR_MSG =
  '오류가 발생했습니다. 개발자 도구(F12)의 콘솔 창을 확인 바랍니다.';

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

  const data = useMemo(
    () => (target ? getImageUrl(target, searchBySource) : null),
    [target, searchBySource],
  );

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

  // 파일이나 양식이 필요한 사이트는 함께 검색하고 결과를 스낵 하나로 알린다.
  const searchWithForm = async (names) => {
    if (!names.length) return;

    const getFile = createFileLoader(data);
    const searches = {
      SauceNao: async () =>
        openWithForm('https://saucenao.com/search.php', {
          file: await getFile(15 * 1024 * 1024),
        }),
      IQDB: async () =>
        openWithForm('https://iqdb.org/', {
          file: await getFile(8 * 1024 * 1024),
        }),
      Ascii2D: () =>
        openWithForm('https://ascii2d.net/search/uri', {
          imageUrl: data,
          inputSelector: 'form:not(#file_upload) input',
        }),
    };

    setSnack({ msg: `${names.join(', ')}에서 검색 중...` });

    const results = await Promise.all(
      names.map(async (name) => {
        try {
          await searches[name]();
          return null;
        } catch (error) {
          console.error(error);
          const reason =
            error instanceof SearchError ? error.message : ERROR_MSG;
          return { name, reason };
        }
      }),
    );

    const failures = results.filter(Boolean);
    if (!failures.length) {
      setSnack();
      return;
    }

    const isSameReason = failures.every(
      ({ reason }) => reason === failures[0].reason,
    );
    const msg = isSameReason
      ? `${failures.map(({ name }) => name).join(', ')}: ${failures[0].reason}`
      : failures.map(({ name, reason }) => `${name}: ${reason}`).join(' / ');
    setSnack({ msg, time: 5000 });
  };

  const handleSauceNao = () => {
    if (!showSauceNao) return;

    searchWithForm(['SauceNao']);
  };

  const handleIqdb = () => {
    if (!showIqdb) return;

    searchWithForm(['IQDB']);
  };

  const handleAscii2D = () => {
    if (!showAscii2D) return;

    searchWithForm(['Ascii2D']);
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
    searchWithForm(
      [
        showSauceNao && 'SauceNao',
        showIqdb && 'IQDB',
        showAscii2D && 'Ascii2D',
      ].filter(Boolean),
    );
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

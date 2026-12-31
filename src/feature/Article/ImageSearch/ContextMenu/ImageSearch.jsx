import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import ImageSearchIcon from '@mui/icons-material/ImageSearch';
import PhotoLibraryIcon from '@mui/icons-material/PhotoLibrary';

import { ARTICLE_IMAGES } from 'constants/selector';
import { ContextMenuItem } from 'core/ContextMenu/components';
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
    searchIqdbMethod,
    searchAscii2DMethod,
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

    open(
      `https://lens.google.com/uploadbyurl?hl=ko&re=df&st=1668437351496&ep=gsbubu&url=${encodeURIComponent(
        data,
      )}`,
      openType,
    );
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

  // 파일을 올릴 수 있는 사이트. SauceNao는 링크 검색이 막혀(403) 업로드만 쓴다.
  const uploadSites = {
    SauceNao: {
      formUrl: 'https://saucenao.com/search.php',
      limit: 15 * 1024 * 1024,
    },
    IQDB: {
      method: searchIqdbMethod,
      linkUrl: 'https://iqdb.org/?url=',
      formUrl: 'https://iqdb.org/',
      limit: 8 * 1024 * 1024,
    },
    Ascii2D: {
      method: searchAscii2DMethod,
      linkUrl: 'https://ascii2d.net/search/url/',
      formUrl: 'https://ascii2d.net/search/file',
      inputSelector: '#file_upload input',
      limit: 10 * 1024 * 1024,
    },
  };

  // 파일을 올리는 사이트는 함께 검색하고 결과를 스낵 하나로 알린다.
  const searchWithForm = async (names) => {
    if (!names.length) return;

    const getFile = createFileLoader(data);

    const searchTarget =
      names.length > 1 ? `${names.length}개 사이트` : names[0];
    const snack = setSnack({
      type: 'loading',
      msg: `${searchTarget}에서 검색 중...`,
    });

    const results = await Promise.all(
      names.map(async (name) => {
        const { formUrl, inputSelector, limit } = uploadSites[name];
        try {
          const file = await getFile(limit);
          await openWithForm(formUrl, { inputSelector, file });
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
      snack.close();
      return;
    }

    const isSameReason = failures.every(
      ({ reason }) => reason === failures[0].reason,
    );
    const msg = isSameReason
      ? `${failures.map(({ name }) => name).join(', ')}: ${failures[0].reason}`
      : failures.map(({ name, reason }) => `${name}: ${reason}`).join('\n');
    snack.update({ type: 'error', msg });
  };

  // 링크 검색은 바로 열고, 파일 업로드는 모아서 한 번에 검색한다.
  const searchSelectable = (names) => {
    const uploads = names.filter((name) => {
      const { method, linkUrl } = uploadSites[name];
      if (method !== 'link') return true;

      open(`${linkUrl}${encodeURIComponent(data)}`, openType);
      return false;
    });
    searchWithForm(uploads);
  };

  const handleSauceNao = () => {
    if (!showSauceNao) return;

    searchSelectable(['SauceNao']);
  };

  const handleIqdb = () => {
    if (!showIqdb) return;

    searchSelectable(['IQDB']);
  };

  const handleAscii2D = () => {
    if (!showAscii2D) return;

    searchSelectable(['Ascii2D']);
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
    searchSelectable(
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
    {
      visible: showGoogle,
      key: 'google',
      label: 'Google',
      handler: handleGoogle,
    },
    {
      visible: showYandex,
      key: 'yandex',
      label: 'Yandex',
      handler: handleYandex,
    },
    {
      visible: showSauceNao,
      key: 'saucenao',
      label: 'SauceNao',
      handler: handleSauceNao,
    },
    { visible: showIqdb, key: 'iqdb', label: 'IQDB', handler: handleIqdb },
    {
      visible: showAscii2D,
      key: 'ascii2d',
      label: 'Ascii2D',
      handler: handleAscii2D,
    },
    {
      visible: showTraceMoe,
      key: 'tracemoe',
      label: 'TraceMoe',
      handler: handleTraceMoe,
    },
    {
      visible: showImgOps,
      key: 'imgops',
      label: 'ImgOps',
      handler: handleImgOps,
    },
    {
      visible: showTinEye,
      key: 'tineye',
      label: 'TinEye',
      handler: handleTinEye,
    },
  ].filter(({ visible }) => visible);

  if (!data) return null;
  return (
    <>
      <ContextMenuItem
        icon={<PhotoLibraryIcon />}
        primary="모든 사이트로 검색"
        usage={[info.id, 'all']}
        shortKey="KeyA"
        onClick={handleAllOpen}
      />
      {sites.map(({ key, label, handler }, index) => (
        <ContextMenuItem
          key={label}
          icon={<ImageSearchIcon />}
          primary={`${label} 검색`}
          shortKey={`Digit${index + 1}`}
          usage={[info.id, key]}
          onClick={handler}
        />
      ))}
    </>
  );
}

export default ImageSearch;

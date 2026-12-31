import { unsafeWindow } from '$';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from '@mui/material';

import { useContent } from 'core/ContentCollector';
import { useLoadChecker } from 'core/LoadChecker';
import { WRITE_LOADED } from 'constants/selector';

import info from './info';
import { $set, $setSource } from './slice';
import { getThumbnail } from './thumbnail';
import ThumbnailCollector from './components/ThumbnailCollector';
import GalleryDialog from './components/GalleryDialog';

const SHARED = '_shared_';

// 에디터에 보여주는 미리보기(blob 주소) -> 본문에 남을 원래 주소
const previews = new Map();
const hookedEditors = new WeakSet();

function restoreUrls(html) {
  let result = html;
  previews.forEach((url, preview) => {
    result = result
      .split(` poster="${preview}"`)
      .join('')
      .split(preview)
      .join(url);
  });
  return result;
}

function showPreviews(editor) {
  // 테마 전환 등으로 에디터가 이미 제거된 경우
  if (!editor.el) return;
  previews.forEach((url, preview) => {
    editor.el.querySelectorAll('img, video').forEach((element) => {
      if (element.getAttribute('src') !== url) return;
      // 영상은 주소를 두고 poster만 바꿈
      const name = element.tagName === 'VIDEO' ? 'poster' : 'src';
      element.setAttribute(name, preview);
      // 표시가 남아 있으면 다음 붙여넣기 때 blob 이미지를 새로 업로드함
      element.removeAttribute('data-fr-image-pasted');
    });
  });
}

function hookEditor(editor) {
  if (!editor || hookedEditors.has(editor)) return;
  hookedEditors.add(editor);

  // 임시 저장과 등록에는 원래 주소를 사용
  editor.events.on('html.get', restoreUrls);
  // blob 주소를 붙여넣으면 새 파일로 업로드되므로 되돌림
  editor.events.on('paste.beforeCleanup', restoreUrls);
  editor.events.on('drop.beforeCleanup', restoreUrls);
  // 업로드 검사가 끝난 다음에 미리보기를 다시 적용
  editor.events.on('paste.after', () => {
    setTimeout(() => showPreviews(editor));
  });
}

export default function MyImage() {
  const dispatch = useDispatch();
  const editorLoaded = useLoadChecker(WRITE_LOADED);
  const { channel } = useContent();
  const { enabled, imgList, forceLoad, firstLoad } = useSelector(
    (state) => state[info.id].storage,
  );
  const [alert, setAlert] = useState(false);
  const [editor, setEditor] = useState(null);
  const [loaded, setLoaded] = useState(false);

  const targetImgList = useMemo(
    () => [...(imgList[SHARED] || []), ...(imgList[channel.id] || [])],
    [channel, imgList],
  );

  // 에디터 조회
  useEffect(() => {
    if (!enabled) return;
    if (!editorLoaded) return;
    if (/edit$/.test(window.location.pathname)) return;
    hookEditor(unsafeWindow.editorInstance);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEditor(unsafeWindow.editorInstance);
  }, [dispatch, editorLoaded, enabled]);

  const handleLoad = useCallback(() => {
    const item =
      targetImgList[Math.floor(Math.random() * targetImgList.length)];
    const img = item?.url;
    if (!img) {
      setAlert(false);
      return;
    }

    const html =
      img.indexOf('.mp4') > -1
        ? `<video src="${img}" autoPlay loop muted playsinline data-orig="gif">`
        : `<img src="${img}">`;
    editor.html.set(html);
    editor.html.insert('<p></p>');
    editor.selection.setAtEnd(editor.$el.get(0));
    setLoaded(true);
    setAlert(false);

    getThumbnail(item).then((result) => {
      if (!result) return;
      if (result.source) {
        dispatch($setSource({ url: img, source: result.source }));
      }
      previews.set(URL.createObjectURL(result.blob), img);
      showPreviews(editor);
    });
  }, [dispatch, targetImgList, editor]);

  useEffect(() => {
    if (!editor) return;
    if (loaded) return;
    if (targetImgList.length === 0) return;

    if (forceLoad || !editor.html.get(true)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      handleLoad();
    } else {
      setAlert(true);
    }
  }, [editor, forceLoad, handleLoad, loaded, targetImgList]);

  const handleConfirmClose = () => {
    setLoaded(true);
    setAlert(false);
  };

  const handleTutorialClose = () => {
    dispatch($set({ key: 'firstLoad', value: false }));
  };

  return (
    <>
      {enabled && <ThumbnailCollector />}
      <GalleryDialog />
      <Dialog open={firstLoad && loaded}>
        <DialogTitle>자짤 처음 사용 안내</DialogTitle>
        <DialogContent>
          <Typography>
            처음 사용하는 자짤은 에디터에서 깨져 보일 수 있습니다. 글을 등록하면
            정상적으로 표시되며, 그 게시물이 열리면 다음부터 에디터에서도
            보입니다.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleTutorialClose}>더 이상 보지 않기</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={alert}>
        <DialogTitle>자동 자짤 적용 여부</DialogTitle>
        <DialogContent>이전에 작성하던 글 내역이 있습니다.</DialogContent>
        <DialogActions>
          <Button onClick={handleConfirmClose}>이전 글 사용</Button>
          <Button onClick={handleLoad}>덮어쓰기</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

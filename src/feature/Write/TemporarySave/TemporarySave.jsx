import { unsafeWindow } from '$';
import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector, useStore } from 'react-redux';
import { Portal, Stack, useMediaQuery } from '@mui/material';

import { WRITE_LOADED } from 'constants/selector';
import { useLoadChecker } from 'core/LoadChecker';
import { hookEditor } from 'func/editorPreview';

import { AutoSaver, SaveButton, LoadButton, SaveStatus } from './components';
import { pruneImages } from './imageCache';
import info from './info';
import { $removeArticle } from './slice';

const COMMIT_KEY = 'AR_TemporarySave_commit';

export default function TemporarySave() {
  const dispatch = useDispatch();
  const store = useStore();
  const editorLoaded = useLoadChecker(WRITE_LOADED);
  const mobile = useMediaQuery((theme) => theme.breakpoints.down('lg'));

  const { enabled, deleteOnCommit } = useSelector(
    (state) => state[info.id].storage,
  );
  const { currentSlot } = useSelector((state) => state[info.id]);
  const [tempArticleContainer, setTemparticleContainer] = useState(null);
  const [editor, setEditor] = useState(null);
  // 마지막으로 저장하거나 불러온 내용
  const savedRef = useRef({});

  // 렌더 컨테이너 생성
  useEffect(() => {
    if (!enabled) return undefined;
    if (!editorLoaded) return undefined;

    const title = document.querySelector('#inputTitle');
    const content = unsafeWindow.editorInstance;
    hookEditor(content);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEditor({ title, content });

    const previewCb = document.querySelector('#hidden-preview-checkbox');

    const taContainer = document.createElement('div');
    previewCb.before(taContainer);
    setTemparticleContainer(taContainer);

    return () => {
      taContainer.remove();
      setTemparticleContainer(null);
    };
  }, [enabled, editorLoaded]);

  useEffect(() => {
    const slot = sessionStorage.getItem(COMMIT_KEY);
    if (!slot) return;
    sessionStorage.removeItem(COMMIT_KEY);

    const from = document.referrer ? new URL(document.referrer).pathname : '';
    const posted =
      /\/(write|edit)$/.test(from) &&
      /^\/b\/[^/]+\/\d+/.test(window.location.pathname);
    if (!posted) return;

    dispatch($removeArticle({ slot }));
    pruneImages(() => store.getState()[info.id].storage.tempArticleList);
  }, [dispatch, store]);

  useEffect(() => {
    const resume = () => sessionStorage.removeItem(COMMIT_KEY);
    document.addEventListener('input', resume);
    return () => document.removeEventListener('input', resume);
  }, []);

  // 작성 버튼을 누르면 등록 후에 지울 글을 기록한다.
  useEffect(() => {
    if (!enabled) return undefined;

    const handler = (e) => {
      if (e.target.closest?.('#submitBtn')) {
        if (deleteOnCommit && currentSlot) {
          sessionStorage.setItem(COMMIT_KEY, currentSlot);
        } else {
          sessionStorage.removeItem(COMMIT_KEY);
        }
      } else if (e.target.closest?.('a')) {
        sessionStorage.removeItem(COMMIT_KEY);
      }
    };
    document.addEventListener('click', handler, true);
    return () => document.removeEventListener('click', handler, true);
  }, [enabled, currentSlot, deleteOnCommit]);

  useEffect(() => {
    if (!editor) return undefined;

    const handler = (e) => {
      if (e.key !== 'Enter' || e.isComposing) return;

      e.preventDefault();
      document.querySelector('#submitBtn')?.click();
    };
    editor.title.addEventListener('keydown', handler);
    return () => editor.title.removeEventListener('keydown', handler);
  }, [editor]);

  if (!enabled) return null;
  if (!tempArticleContainer) return null;

  return (
    <>
      <AutoSaver editor={editor} savedRef={savedRef} />
      <Portal container={tempArticleContainer}>
        <Stack
          direction={mobile ? 'column' : 'row'}
          sx={{
            pb: 2,
            gap: mobile ? 0.5 : 1.5,
            alignItems: mobile ? 'stretch' : 'center',
            flexWrap: mobile ? 'nowrap' : 'wrap',
          }}
        >
          <Stack direction="row" sx={{ gap: 1 }}>
            <SaveButton editor={editor} savedRef={savedRef} fill={mobile} />
            <LoadButton editor={editor} savedRef={savedRef} fill={mobile} />
          </Stack>
          <SaveStatus />
        </Stack>
      </Portal>
    </>
  );
}

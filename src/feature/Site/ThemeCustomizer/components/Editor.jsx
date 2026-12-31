import { useEffect, useSyncExternalStore } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useMediaQuery } from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';

import { dark, light } from 'theme';

import { readDraft, writeDraft } from '../func/draft';
import { getSiteState, subscribeSite } from '../func/themeView';
import info from '../info';
import { setDraft } from '../slice';
import Panel from './Panel';

// 색을 끄는 동안 저장이 잦지 않게 모아서 저장한다.
const WRITE_DELAY = 300;

// 편집 중인 초안을 이 탭에 남겨 페이지를 옮겨도 이어지게 한다.
function useDraftStorage(draft) {
  const dispatch = useDispatch();

  useEffect(() => {
    if (!draft) {
      writeDraft(null);
      return undefined;
    }

    const write = () => writeDraft(draft);
    const timer = setTimeout(write, WRITE_DELAY);
    window.addEventListener('pagehide', write);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pagehide', write);
    };
  }, [draft]);

  // 뒤로 가기로 되살아난 페이지는 마지막 초안을 다시 읽는다.
  useEffect(() => {
    const handlePageShow = (e) => {
      if (e.persisted) dispatch(setDraft(readDraft()));
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, [dispatch]);
}

export default function Editor() {
  const draft = useSelector((state) => state[info.id].draft);
  useDraftStorage(draft);
  // 패널은 미리 보는 색이 아니라 사용자의 원래 라이트/다크를 따른다.
  const browserDark = useMediaQuery('(prefers-color-scheme: dark)');
  const siteState = useSyncExternalStore(subscribeSite, getSiteState);

  if (!draft) return null;

  return (
    <ThemeProvider
      theme={browserDark || siteState.startsWith('dark') ? dark : light}
    >
      <Panel draft={draft} />
    </ThemeProvider>
  );
}

import { useEffect, useLayoutEffect } from 'react';
import { useSelector } from 'react-redux';

import store from 'store';
import Editor from './components/Editor';
import { showTheme, watchSite } from './func/themeView';
import info from './info';

// 사이트 색이 먼저 보이지 않도록 첫 렌더링 전에 적용한다.
const { storage: initialStorage, draft: initialDraft } =
  store.getState()[info.id];
showTheme(initialStorage, initialDraft);

export default function ThemeCustomizer() {
  const storage = useSelector((state) => state[info.id].storage);
  const draft = useSelector((state) => state[info.id].draft);

  useLayoutEffect(() => {
    showTheme(storage, draft);
  }, [storage, draft]);

  useEffect(() => watchSite(), []);

  return <Editor />;
}

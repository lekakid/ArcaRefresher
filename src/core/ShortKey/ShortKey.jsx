import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { useOpenState } from 'core/ConfigMenu/hooks';
import { useContent } from 'core/ContentCollector';
import { markUsed } from 'store/usage';

import useArcaShortKeyBlocker from './useArcaShortKeyBlocker';
import { actionList } from './actionList';
import { getHandler } from './handlerStore';
import { findAction, toKeyMap } from './keyMap';
import keyFilter from './keyFilter';
import info from './info';

// 스크립트가 띄운 창과 메뉴 안에서 누른 키인지 확인
function isInModal(e) {
  return !!e.target.closest?.('.MuiModal-root');
}

export default function ShortKey() {
  const content = useContent();
  const setBlocker = useArcaShortKeyBlocker();

  const configOpen = useOpenState();
  const { enabled, keyTable } = useSelector((state) => state[info.id].storage);

  useEffect(() => {
    // 설정 창에서는 단축키 사용 여부와 관계없이 사이트 단축키를 모두 막는다
    if (configOpen) {
      setBlocker(true);
      return () => setBlocker(false);
    }
    // 단축키를 사용하지 않아도 창 안에서 누른 키는 사이트에 전달하지 않는다
    if (!enabled) {
      setBlocker(isInModal);
      return () => setBlocker(false);
    }

    let page;
    if (content.article) page = 'article';
    else if (content.category) page = 'board';

    const keyMap = toKeyMap(keyTable);

    setBlocker((e) => {
      if (isInModal(e)) return true;

      // 검색창 등 텍스트 입력칸 (막을 경우 게시물 에디터 등의 일부 동작을 방해함)
      if (e.target.matches('input, textarea, [contenteditable]')) return false;

      // 단축키로서 사용을 허용하지 않는 키 (1~9 채널 단축키 사용 허용)
      if (keyFilter.test(e.code)) return false;

      return true;
    });

    const eventListener = (e) => {
      if (isInModal(e)) return;

      // 검색창 등 텍스트 입력칸
      if (e.target.matches('input, textarea, [contenteditable]')) return;

      // 조합키를 사용하는 경우
      if (e.ctrlKey || e.altKey || e.shiftKey || e.metaKey) return;

      // 단축키로서 사용을 허용하지 않는 키
      if (keyFilter.test(e.code)) return;

      // 핸들러는 수시로 등록·해제되므로 키를 누른 시점에 찾는다
      const target = findAction(
        actionList,
        keyMap,
        e.code,
        page,
        ({ action }) => !!getHandler(action),
      );
      if (!target) return;

      markUsed(info.id, target.action.split('/')[1]);
      getHandler(target.action)(e);
    };

    document.addEventListener('keydown', eventListener);

    return () => {
      document.removeEventListener('keydown', eventListener);
      setBlocker(false);
    };
  }, [content, enabled, configOpen, keyTable, setBlocker]);

  return null;
}

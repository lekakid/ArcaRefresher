import { createContext, useContext, useEffect } from 'react';
import { useDispatch } from 'react-redux';

import { addTrigger, removeTrigger } from '../slice';

// 현재 우클릭 메뉴의 모듈 id, 대상 엘리먼트, 메뉴 닫기 함수
export const MenuContext = createContext({
  id: null,
  target: null,
  closeMenu: () => {},
});

/**
 * 우클릭 메뉴를 표시할 대상을 등록하고, 우클릭한 대상을 가져옵니다.
 *
 * 우클릭한 위치에서 선택자에 맞는 가장 가까운 부모를 찾습니다.
 * @param {string} [selector]   대상의 선택자. 비어있으면 등록하지 않습니다.
 * @return {Element}            우클릭한 대상. 없으면 null 또는 undefined
 */
export default function useContextMenu(selector) {
  const dispatch = useDispatch();
  const { id, target } = useContext(MenuContext);

  useEffect(() => {
    if (!selector) return undefined;

    const trigger = { key: id, selector };
    dispatch(addTrigger(trigger));

    return () => dispatch(removeTrigger(trigger));
  }, [dispatch, id, selector]);

  return target;
}

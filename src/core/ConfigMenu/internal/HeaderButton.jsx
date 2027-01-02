// @temporary 4.1.0 설정 버튼 이동 안내
import { useLayoutEffect } from 'react';
import ReactDOM from 'react-dom';
import { useDispatch, useSelector } from 'react-redux';

import { NAVIGATION_LOADED, NAVIGATION_MENU } from 'constants/selector';
import { useLoadChecker } from 'core/LoadChecker';

import { isControlVisible } from './controlEl';
import info from '../info';
import { setMovedNotice, setOpen } from '../slice';

// 렌더 컨테이너
const navEl = document.createElement('li');
navEl.classList.add('nav-item', 'dropdown');

/**
 * 옮기기 전 위치의 설정 버튼. 누르면 옮긴 위치를 안내하고, 안내를 마치면 사라진다.
 */
export default function HeaderButton() {
  const dispatch = useDispatch();
  const navigationLoaded = useLoadChecker(NAVIGATION_LOADED);
  const { movedNoticeDone } = useSelector((state) => state[info.id].storage);

  useLayoutEffect(() => {
    if (!navigationLoaded || movedNoticeDone) return undefined;

    const nav = document.querySelector(NAVIGATION_MENU);
    if (!nav) return undefined;
    const searchbarEl = nav.querySelector('.nav-channel-search-wrapper');
    nav.insertBefore(navEl, searchbarEl);
    return () => navEl.remove();
  }, [navigationLoaded, movedNoticeDone]);

  if (movedNoticeDone) return null;

  return ReactDOM.createPortal(
    <a
      className="nav-link"
      href="#"
      onClick={(e) => {
        e.preventDefault();
        // 가리킬 버튼이 보이지 않으면 바로 설정을 연다.
        dispatch(isControlVisible() ? setMovedNotice(true) : setOpen(true));
      }}
    >
      <span className="d-inline">리프레셔</span>
      <span className="d-none d-sm-inline ml-2 ion-gear-a" />
    </a>,
    navEl,
  );
}

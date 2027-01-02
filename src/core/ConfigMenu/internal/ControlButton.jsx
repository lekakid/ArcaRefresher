import { useLayoutEffect } from 'react';
import ReactDOM from 'react-dom';
import { useDispatch, useSelector } from 'react-redux';

import { NAV_CONTROL, NAV_CONTROL_SITE_CONFIG } from 'constants/selector';
import { useLoadChecker } from 'core/LoadChecker';
import { isTextField } from 'func/dom';

import controlEl from './controlEl';
import RefresherIcon from './RefresherIcon';
import info from '../info';
import { $setMovedNoticeDone, setOpen } from '../slice';

export default function ControlButton() {
  const dispatch = useDispatch();
  const controlLoaded = useLoadChecker(NAV_CONTROL);
  // @temporary 4.1.0 설정 버튼 이동 안내
  const { movedNoticeDone } = useSelector((state) => state[info.id].storage);
  const siteConfigLoaded = useLoadChecker(NAV_CONTROL_SITE_CONFIG);

  // 사이트 설정 버튼은 사이트 스크립트가 나중에 맨 앞에 넣으므로, 생기면 다시 맨 앞으로 옮긴다.
  useLayoutEffect(() => {
    if (!controlLoaded) return;

    document.querySelector(NAV_CONTROL)?.prepend(controlEl);
  }, [controlLoaded, siteConfigLoaded]);

  // 버튼이 없거나 보이지 않는 경우 ! 입력 시 설정 화면 표시
  useLayoutEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== '!') return;
      if (
        !document.querySelector('.root-container.single') &&
        controlEl.parentElement
      )
        return;
      if (isTextField(e.target)) return;

      dispatch(setOpen(true));
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [dispatch]);

  return ReactDOM.createPortal(
    <a
      href="#"
      title="리프레셔 설정"
      aria-label="리프레셔 설정"
      onClick={(e) => {
        e.preventDefault();
        // @temporary 4.1.0 설정 버튼 이동 안내
        // 새 위치를 아는 것이므로 안내하지 않는다.
        if (!movedNoticeDone) dispatch($setMovedNoticeDone(true));
        dispatch(setOpen(true));
      }}
    >
      {/* 크기와 색은 사이트의 .nav-control li span 스타일을 따른다 */}
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          verticalAlign: 'top',
        }}
      >
        <RefresherIcon width="69%" height="69%" />
      </span>
    </a>,
    controlEl,
  );
}

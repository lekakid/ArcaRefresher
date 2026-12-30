import { GM_info } from '$';
import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { isWritingComment } from 'func/comment';

import { fetchChangeLog, isPreview, pickChangeLog } from './changeLog';
import { compare } from './func';
import info from './info';
import { $setCheckedVersion, openAutoChangeLog, closeChangeLog } from './slice';

function isTyping() {
  const element = document.activeElement;
  return (
    !!element?.isContentEditable ||
    !!element?.matches('input, textarea, select, iframe') ||
    isWritingComment()
  );
}

/**
 * 업데이트되면 새 버전의 변경사항 창을 엽니다. 시도는 페이지마다 한 번입니다.
 *
 * @param {boolean} updated 알려야 하는 업데이트가 있는지 여부
 * @param {boolean} latest 이 탭의 버전이 마지막으로 로드된 버전인지 여부
 * @param {string} since 마지막으로 확인한 버전
 */
export default function useAutoChangeLog(updated, latest, since) {
  const dispatch = useDispatch();
  const { open, list } = useSelector((state) => state[info.id].changeLog);
  // effect가 다시 실행되어도 요청은 한 번만 보낸다
  const requestRef = useRef(null);
  const doneRef = useRef(false);
  const autoOpen = open && list !== null;

  useEffect(() => {
    if (!updated || !latest || doneRef.current) return undefined;

    let active = true;
    // 탭이 보일 때 요청하고, 보이는 상태에서 연다
    const proceed = () => {
      if (document.visibilityState !== 'visible') return;

      requestRef.current ??= fetchChangeLog();
      requestRef.current.then(
        (result) => {
          if (!active || doneRef.current) return;
          if (document.visibilityState !== 'visible') return;
          doneRef.current = true;

          const { version: installed } = GM_info.script;
          const newList = pickChangeLog(result, installed, isPreview()).filter(
            ({ version }) =>
              version === 'next' || compare(version, since).diff > 0,
          );
          if (newList.length === 0) {
            dispatch($setCheckedVersion(installed));
            return;
          }
          // 입력을 방해하지 않는다. 확인 처리하지 않아 다음 페이지에서 다시 연다
          if (isTyping()) return;

          dispatch(openAutoChangeLog({ since, list: newList }));
        },
        (error) => {
          if (!active || doneRef.current) return;
          doneRef.current = true;
          console.warn('[VersionInfo] 변경사항 요청 실패', error);
        },
      );
    };

    document.addEventListener('visibilitychange', proceed);
    proceed();
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', proceed);
    };
  }, [updated, latest, since, dispatch]);

  // 다른 탭에서 확인 처리하면 자동으로 연 창을 닫는다
  useEffect(() => {
    if (autoOpen && !updated) dispatch(closeChangeLog());
  }, [autoOpen, updated, dispatch]);
}

import { useCallback, useEffect, useRef, useState } from 'react';

import { subscribeUnsaved } from 'store/storage';

// 이용자가 바꾼 것이 아니라 스크립트가 스스로 저장하는 액션
const AUTOMATIC_ACTIONS = new Set([
  'Memo/$updateMemoNick',
  'MyImage/$setSource',
  'TemporarySave/$removeArticle',
  '__VersionInfo__/$setLastVersion',
  '__VersionInfo__/$setCheckedVersion',
]);

/**
 * 닫은 알림을 이용자가 바꾼 값이 저장되지 않았을 때 다시 엽니다.
 * 자동 저장(payload.auto)으로는 탭마다 한 번만 다시 엽니다.
 *
 * @param {boolean} initialClosed
 * @param {function(Object): boolean} [matches] 이 알림에 해당하는 액션인지 확인. 값이 바뀌지 않아야 합니다.
 * @return {[boolean, function]} [닫힘 여부, 닫는 함수]
 */
export default function useReopenOnUnsaved(initialClosed, matches) {
  const [closed, setClosed] = useState(initialClosed);
  const closedRef = useRef(initialClosed);
  const autoUsed = useRef(false);

  const close = useCallback(() => {
    closedRef.current = true;
    setClosed(true);
  }, []);

  useEffect(
    () =>
      subscribeUnsaved((action) => {
        if (!closedRef.current) return;
        if (AUTOMATIC_ACTIONS.has(action.type)) return;
        if (matches && !matches(action)) return;
        if (action.payload?.auto) {
          if (autoUsed.current) return;
          autoUsed.current = true;
        }

        closedRef.current = false;
        setClosed(false);
      }),
    [matches],
  );

  return [closed, close];
}

// 자동 동기화의 실행 시점, 알림, 병합 창
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSelector, useStore } from 'react-redux';

import configMenuInfo from 'core/ConfigMenu/info';
import { useSnackbarAlert } from 'core/SnackbarAlert';
import { subscribeModified } from 'store/storage';

import useAsk from '../DataManagement/ConfigMenu/useAsk';
import { readAuto, subscribeAuto, writeAuto } from './autoState';
import MergeDialog from './ConfigMenu/MergeDialog';
import { STOPPED_MESSAGES, getErrorMessage } from './ConfigMenu/messages';
import SyncError from './errors';
import { runAutoSync, runSync } from './sync';

// 설정을 이만큼 더 바꾸지 않으면 올린다.
const EDIT_DELAY = 10 * 1000;

const CONFLICT_MESSAGE =
  '현재 설정과 Drive의 설정이 서로 달라 병합 검토가 필요합니다.';

export default function AutoSync() {
  const store = useStore();
  const open = useSelector((state) => state[configMenuInfo.id].open);
  const setSnack = useSnackbarAlert();
  const [auto, setAuto] = useState(readAuto);
  const [reviewing, setReviewing] = useState(false);
  const [chooseItems, mergeRequest] = useAsk();
  const reviewRef = useRef(null);
  const wasOpen = useRef(open);

  const run = useCallback(
    async (trigger) => {
      const stopped = await runAutoSync({ store, trigger });
      if (stopped) {
        setSnack({ type: 'error', msg: STOPPED_MESSAGES[stopped] });
      }
    },
    [store, setSnack],
  );

  // 설정 창을 닫으면 다른 탭이 바꾼 상태를 읽는다.
  const [shownOpen, setShownOpen] = useState(open);
  if (shownOpen !== open) {
    setShownOpen(open);
    if (!open) setAuto(readAuto());
  }

  useEffect(() => subscribeAuto(() => setAuto(readAuto())), []);

  useEffect(() => {
    run('load');
  }, [run]);

  useEffect(() => {
    let timer;
    const unsubscribe = subscribeModified(() => {
      clearTimeout(timer);
      timer = setTimeout(() => run('edit'), EDIT_DELAY);
    });
    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, [run]);

  useEffect(() => {
    if (wasOpen.current === open) return;
    wasOpen.current = open;

    if (open) {
      reviewRef.current?.abort();
      return;
    }
    run('close');
  }, [open, run]);

  const review = useCallback(async () => {
    if (reviewRef.current) return;
    const controller = new AbortController();
    reviewRef.current = controller;
    setReviewing(true);

    try {
      await runSync({
        store,
        chooseItems: (items) => chooseItems({ items }, controller.signal),
        signal: controller.signal,
      });
      setSnack({ type: 'success', msg: '동기화했습니다.' });
    } catch (error) {
      if (error.code === 'loggedOut') writeAuto({ stopped: 'loggedOut' });
      if (error.code !== 'aborted') {
        if (!(error instanceof SyncError)) {
          console.error('[SettingSync]', error);
        }
        setSnack({ type: 'error', msg: getErrorMessage(error) });
      }
    }

    reviewRef.current = null;
    setAuto(readAuto());
    setReviewing(false);
  }, [store, chooseItems, setSnack]);

  // 지금 알려야 하는 충돌
  const conflictKey =
    !open &&
    !reviewing &&
    auto?.held &&
    !auto.stopped &&
    auto.heldKey !== auto.dismissedKey
      ? auto.heldKey
      : null;

  useEffect(() => {
    if (!conflictKey) return undefined;

    const snack = setSnack({
      type: 'info',
      msg: CONFLICT_MESSAGE,
      time: null,
      action: { label: '검토하기', onClick: review },
      onClose: () => writeAuto({ dismissedKey: conflictKey }),
    });
    return snack.close;
  }, [conflictKey, review, setSnack]);

  return (
    <MergeDialog
      items={mergeRequest?.props.items ?? null}
      source="drive"
      onSubmit={(choices) => mergeRequest?.done(choices)}
      onCancel={() => mergeRequest?.done(null)}
    />
  );
}

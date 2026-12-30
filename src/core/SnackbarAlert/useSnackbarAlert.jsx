import { useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { nanoid } from '@reduxjs/toolkit';

import handlers from './handlers';
import { closeSnack, openSnack, updateSnack } from './slice';

// 종류별 기본 표시 시간(ms). null이면 자동으로 닫히지 않는다.
const DEFAULT_TIME = {
  success: 3000,
  info: 3000,
  error: 6000,
  loading: null,
};

// 함수는 store에 넣을 수 없어 따로 둔다.
function createPayload(id, { type = 'info', msg, time, action, onClose }) {
  if (action || onClose) handlers.set(id, { action, onClose });
  else handlers.delete(id);

  return {
    key: nanoid(),
    id,
    type,
    msg,
    time: time === undefined ? DEFAULT_TIME[type] : time,
    ...(action && { actionLabel: action.label }),
  };
}

/**
 * 알림에는 action({ label, onClick })과, 이용자가 ✕로 닫을 때 부르는 onClose를
 * 줄 수 있다. time이 null이면 자동으로 닫히지 않는다.
 * @return {function} 알림을 띄우는 함수. 그 알림만 다루는 { close, update }를 반환한다.
 */
export default function useSnackbarAlert() {
  const dispatch = useDispatch();

  const setSnack = useCallback(
    (snack) => {
      const id = nanoid();
      dispatch(openSnack(createPayload(id, snack)));

      return {
        close: () => {
          dispatch(closeSnack(id));
        },
        // 이미 닫혔으면 새 알림으로 띄운다.
        update: (next) => {
          dispatch(updateSnack(createPayload(id, next)));
        },
      };
    },
    [dispatch],
  );

  return setSnack;
}

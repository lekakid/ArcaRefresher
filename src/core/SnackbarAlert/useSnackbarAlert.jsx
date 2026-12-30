import { useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { nanoid } from '@reduxjs/toolkit';

import { closeSnack, openSnack, updateSnack } from './slice';

// 종류별 기본 표시 시간(ms). null이면 자동으로 닫히지 않는다.
const DEFAULT_TIME = {
  success: 3000,
  info: 3000,
  error: 6000,
  loading: null,
};

function createPayload(id, { type = 'info', msg, time }) {
  return {
    key: nanoid(),
    id,
    type,
    msg,
    time: time ?? DEFAULT_TIME[type],
  };
}

/**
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

import { createSlice } from '@reduxjs/toolkit';
import info from './info';

// 동시에 보이는 알림의 최대 개수
const MAX_SNACKS = 3;

const initialState = {
  // 오래된 것부터 쌓인다.
  snacks: [],
};

const findOpen = (state, id) =>
  state.snacks.find((snack) => snack.open && snack.id === id);

// 진행 중 알림은 작업마다 따로 보여야 하므로 같은 알림으로 보지 않는다.
const findSame = (state, { type, msg }) =>
  type === 'loading'
    ? undefined
    : state.snacks.find(
        (snack) => snack.open && snack.type === type && snack.msg === msg,
      );

// 내용이나 시간을 새로 시작한다.
function restart(snack, changes) {
  Object.assign(snack, changes);
  snack.rev += 1;
}

// 자리가 없을 때 닫을 알림을 고른다.
function pickVictim(snacks) {
  // 누를 것이 있는 알림은 다른 알림이 없을 때만 닫는다.
  const plain = snacks.filter(({ actionLabel }) => !actionLabel);
  return (
    plain.find(({ type }) => type === 'success' || type === 'info') ??
    plain.find(({ type }) => type === 'error') ??
    plain[0] ??
    snacks[0]
  );
}

function addSnack(state, payload) {
  const same = findSame(state, payload);
  if (same) {
    const { id, time, actionLabel } = payload;
    restart(same, { id, time, actionLabel });
    return;
  }

  const opened = state.snacks.filter((snack) => snack.open);
  if (opened.length >= MAX_SNACKS) pickVictim(opened).open = false;
  state.snacks.push({ ...payload, rev: 0, open: true });
}

export const slice = createSlice({
  name: info.id,
  initialState,
  reducers: {
    openSnack(state, action) {
      addSnack(state, action.payload);
    },
    updateSnack(state, action) {
      const { id, type, msg, time, actionLabel } = action.payload;
      const own = findOpen(state, id);
      if (!own) {
        addSnack(state, action.payload);
        return;
      }

      const same = findSame(state, action.payload);
      if (same && same !== own) {
        own.open = false;
        restart(same, { id, time, actionLabel });
        return;
      }

      restart(own, { type, msg, time, actionLabel });
    },
    closeSnack(state, action) {
      // 이미 닫혔거나 주인이 바뀌었으면 아무것도 하지 않는다.
      const snack = findOpen(state, action.payload);
      if (snack) snack.open = false;
    },
    // 닫히는 애니메이션이 끝난 알림을 제거한다.
    removeSnack(state, action) {
      state.snacks = state.snacks.filter(({ key }) => key !== action.payload);
    },
  },
});

export const { openSnack, updateSnack, closeSnack, removeSnack } =
  slice.actions;

export default [info.id, slice.reducer];

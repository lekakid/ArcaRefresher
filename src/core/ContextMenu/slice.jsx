import { original } from '@reduxjs/toolkit';
import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  // r: right click
  // sr: shift + right click
  // cr: ctrl + right click
  interactionType: 'r',
};

const slice = createConfigSlice(info, {
  defaultStorage,
  stats: {
    set: {
      interactionType: [
        '메뉴 호출 방식',
        { r: 'R Click', sr: 'Shift + R Click', cr: 'Ctrl + R Click' },
      ],
    },
  },
  sync: {},
  initialState: {
    mousePos: null,
    triggerList: [],
  },
  reducers: {
    setOpen(state, action) {
      state.mousePos = action.payload;
    },
    addTrigger(state, action) {
      state.triggerList.push(action.payload);
    },
    removeTrigger(state, action) {
      const i = original(state.triggerList).indexOf(action.payload);
      if (i !== -1) state.triggerList.splice(i, 1);
    },
  },
});

export const { $set, setOpen, addTrigger, removeTrigger } = slice.actions;

export default slice.entry;

import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  position: 'beforeHead',
};

const slice = createConfigSlice(info, {
  defaultStorage,
  sync: {},
});

export default slice.entry;

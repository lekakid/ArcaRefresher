import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  blockAll: false,
  blockDeleted: true,
  blockReported: true,
};

const slice = createConfigSlice(info, {
  defaultStorage,
});

export default slice.entry;

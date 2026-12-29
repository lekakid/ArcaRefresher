import createConfigSlice from 'store/createConfigSlice';
import info from './info';

const defaultStorage = {
  countdown: 5,
  maxTime: -1,
  refreshOnArticle: false,
  progressPos: 'bottom left',
};

const slice = createConfigSlice(info, {
  defaultStorage,
});

export default slice.entry;

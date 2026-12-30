import InfoIcon from '@mui/icons-material/Info';

import ExifExplorer from './ExifExplorer';
import group from '../../group.jsx';
import info from '../info';

/** @type {ConfigMenuInfo} */
export default {
  id: info.id,
  group,
  Icon: InfoIcon,
  label: info.name,
  View: ExifExplorer,
};

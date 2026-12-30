import InfoIcon from '@mui/icons-material/Info';

import VersionInfo from './VersionInfo';
import systemGroup from '../../group.jsx';
import info from '../info';

export default {
  id: info.id,
  group: systemGroup,
  Icon: InfoIcon,
  label: info.name,
  View: VersionInfo,
};

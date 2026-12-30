import SettingsIcon from '@mui/icons-material/Settings';

import DataManagement from './DataManagement';
import systemGroup from '../../group.jsx';
import info from '../info';

export default {
  id: info.id,
  group: systemGroup,
  Icon: SettingsIcon,
  label: info.name,
  View: DataManagement,
};

import SettingsIcon from '@mui/icons-material/Settings';

import DataManagement from './DataManagement';
import { coreGroup } from '../../group.jsx';
import info from '../info';

export default {
  id: info.id,
  group: coreGroup,
  Icon: SettingsIcon,
  label: info.name,
  View: DataManagement,
};

import GroupIcon from '@mui/icons-material/Group';

import ShortKey from './ShortKey';
import { menuGroup } from '../../group.jsx';
import info from '../info';

/** @type {ConfigMenuInfo} */
export default {
  id: info.id,
  group: menuGroup,
  Icon: GroupIcon,
  label: info.name,
  View: ShortKey,
};

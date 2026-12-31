import PropTypes from 'prop-types';
import {
  Chip,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
} from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';

import { formatDate, isActive } from '../func/notice';
import NoticeTitle from './NoticeTitle';

export default function NoticeList({ notices, readIds, now, onSelect }) {
  return (
    <List disablePadding>
      {notices.map((notice, index) => (
        <ListItem
          key={notice.id}
          disablePadding
          divider={index < notices.length - 1}
        >
          <ListItemButton
            data-notice-id={notice.id}
            sx={{ px: 3, py: 1.5, gap: 1 }}
            onClick={() => onSelect(notice.id)}
          >
            <ListItemText
              sx={{ m: 0, wordBreak: 'keep-all', overflowWrap: 'anywhere' }}
              primary={
                <>
                  <NoticeTitle notice={notice} />
                  {!readIds.includes(notice.id) && isActive(notice, now) && (
                    <Chip
                      size="small"
                      color="primary"
                      label="신규"
                      sx={{ ml: 1 }}
                    />
                  )}
                </>
              }
              secondary={formatDate(notice.startAt)}
            />
            <ChevronRightIcon sx={{ color: 'action.active' }} />
          </ListItemButton>
        </ListItem>
      ))}
    </List>
  );
}

NoticeList.propTypes = {
  notices: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      startAt: PropTypes.string.isRequired,
    }),
  ).isRequired,
  readIds: PropTypes.arrayOf(PropTypes.string).isRequired,
  now: PropTypes.number.isRequired,
  onSelect: PropTypes.func.isRequired,
};

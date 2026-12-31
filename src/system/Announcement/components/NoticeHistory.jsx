import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { useSelector, useStore } from 'react-redux';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Collapse,
  Divider,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import CampaignIcon from '@mui/icons-material/Campaign';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';

import { formatDate, isActive } from '../func/notice';
import refreshNotices from '../func/refresh';
import info from '../info';
import useNow from '../useNow';

const PAGE_SIZE = 5;

function HistoryItem({ notice, fresh, divider }) {
  const [expanded, setExpanded] = useState(false);
  const { title, body, startAt, severity, link } = notice;

  return (
    <ListItem disablePadding divider={divider} sx={{ display: 'block' }}>
      <ListItemButton
        aria-expanded={expanded}
        onClick={() => setExpanded((value) => !value)}
      >
        <ListItemIcon sx={{ minWidth: 36 }}>
          {severity === 'warning' ? (
            <WarningAmberIcon color="warning" />
          ) : (
            <CampaignIcon />
          )}
        </ListItemIcon>
        <ListItemText
          sx={{ wordBreak: 'keep-all', overflowWrap: 'anywhere' }}
          primary={
            <>
              {title}
              {fresh && (
                <Chip
                  size="small"
                  color="primary"
                  label="신규"
                  sx={{ ml: 1 }}
                />
              )}
            </>
          }
          secondary={formatDate(startAt)}
        />
        <ExpandMoreIcon
          sx={{
            color: 'action.active',
            transform: expanded ? 'rotate(180deg)' : 'none',
            transition: 'transform .15s',
          }}
        />
      </ListItemButton>
      <Collapse in={expanded} unmountOnExit>
        <Box sx={{ pl: 6.5, pr: 2, pb: 1.5 }}>
          <Typography
            variant="body2"
            sx={{
              color: 'text.secondary',
              whiteSpace: 'pre-line',
              wordBreak: 'keep-all',
              overflowWrap: 'anywhere',
            }}
          >
            {body}
          </Typography>
          {link && (
            <Button
              variant="text"
              size="small"
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              sx={{ mt: 0.5, ml: -0.5 }}
            >
              {link.label}
            </Button>
          )}
        </Box>
      </Collapse>
    </ListItem>
  );
}

HistoryItem.propTypes = {
  notice: PropTypes.shape({
    title: PropTypes.string.isRequired,
    body: PropTypes.string.isRequired,
    startAt: PropTypes.string.isRequired,
    severity: PropTypes.oneOf(['info', 'warning']).isRequired,
    link: PropTypes.shape({
      label: PropTypes.string.isRequired,
      url: PropTypes.string.isRequired,
    }),
  }).isRequired,
  fresh: PropTypes.bool.isRequired,
  divider: PropTypes.bool.isRequired,
};

/** 창이 열릴 때 한 번 요청하고 시작한 공지를 최신순으로 보여준다 */
export default function NoticeHistory({ open, onRetry }) {
  const store = useStore();
  const { notices, readIds } = useSelector((state) => state[info.id].storage);
  const now = useNow();
  const [status, setStatus] = useState('loading');
  const [all, setAll] = useState(false);

  useEffect(() => {
    if (!open) return undefined;

    let active = true;
    refreshNotices(store).then(
      () => {
        if (active) setStatus('done');
      },
      (error) => {
        console.warn('[Announcement] 공지 요청 실패', error);
        if (active) setStatus('error');
      },
    );
    return () => {
      active = false;
    };
  }, [open, store]);

  const history = notices
    .filter((item) => Date.parse(item.startAt) <= now)
    .sort((a, b) => Date.parse(b.startAt) - Date.parse(a.startAt));
  const shown = all ? history : history.slice(0, PAGE_SIZE);
  const hasMore = shown.length < history.length;

  return (
    <>
      {status === 'error' && (
        <Stack sx={{ alignItems: 'center', gap: 1 }}>
          <Typography>공지사항을 불러오지 못했습니다.</Typography>
          <Button variant="outlined" onClick={onRetry}>
            다시 시도
          </Button>
        </Stack>
      )}
      {history.length === 0 && status === 'loading' && (
        <Box sx={{ textAlign: 'center', py: 2 }}>
          <CircularProgress />
        </Box>
      )}
      {history.length === 0 && status === 'done' && (
        <Typography sx={{ color: 'text.secondary' }}>
          공지사항이 없습니다.
        </Typography>
      )}
      {history.length > 0 && (
        <Paper variant="outlined">
          <List disablePadding>
            {shown.map((notice, index) => (
              <HistoryItem
                key={notice.id}
                notice={notice}
                fresh={!readIds.includes(notice.id) && isActive(notice, now)}
                divider={index < shown.length - 1}
              />
            ))}
          </List>
          {hasMore && (
            <>
              <Divider />
              <Button fullWidth variant="text" onClick={() => setAll(true)}>
                더 보기
              </Button>
            </>
          )}
        </Paper>
      )}
    </>
  );
}

NoticeHistory.propTypes = {
  open: PropTypes.bool.isRequired,
  onRetry: PropTypes.func.isRequired,
};

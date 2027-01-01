import PropTypes from 'prop-types';
import {
  Button,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
} from '@mui/material';
import CampaignIcon from '@mui/icons-material/Campaign';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';

import { NoticeCard, NOTICE_PRIORITY } from 'components/Notice';

import { formatDate } from '../func/notice';
import NoticeTitle from './NoticeTitle';

const MAX_VISIBLE = 3;

/**
 * 읽지 않은 공지 여러 개의 제목을 모은 알림 카드.
 * 앞의 일부만 보여주고 나머지는 공지사항 창에서 보게 한다.
 */
export default function BundleCard({
  notices,
  onSelect,
  onOpenList,
  onReadAll,
}) {
  return (
    <NoticeCard
      open
      priority={NOTICE_PRIORITY.announcement}
      icon={<CampaignIcon />}
      title={`새 리프레셔 공지 ${notices.length}개`}
      width={440}
      onClose={onReadAll}
      content={
        <List
          disablePadding
          sx={{
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
            maxHeight: '40vh',
            overflow: 'auto',
            px: 2,
            mb: 1.5,
            wordBreak: 'keep-all',
            overflowWrap: 'anywhere',
          }}
        >
          {notices.slice(0, MAX_VISIBLE).map((notice) => (
            <ListItem key={notice.id} disablePadding>
              <ListItemButton
                sx={{
                  gap: 1,
                  py: 1,
                  pl: 1.75,
                  pr: 1,
                  borderRadius: 2,
                  bgcolor: 'action.hover',
                  '&:hover': { bgcolor: 'action.selected' },
                }}
                onClick={() => onSelect(notice.id)}
              >
                <ListItemText
                  sx={{ m: 0 }}
                  primary={<NoticeTitle notice={notice} />}
                  secondary={formatDate(notice.startAt)}
                  slotProps={{
                    primary: {
                      variant: 'body2',
                      sx: { fontSize: '0.9375rem', fontWeight: 500 },
                    },
                    secondary: { variant: 'caption' },
                  }}
                />
                <ChevronRightIcon
                  fontSize="small"
                  sx={{ color: 'action.active' }}
                />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      }
      actions={
        <>
          {notices.length > MAX_VISIBLE && (
            <Button variant="text" onClick={onOpenList}>
              공지사항 창으로
            </Button>
          )}
          <Button variant="contained" onClick={onReadAll}>
            모두 확인
          </Button>
        </>
      }
    />
  );
}

BundleCard.propTypes = {
  notices: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      startAt: PropTypes.string.isRequired,
    }),
  ).isRequired,
  onSelect: PropTypes.func.isRequired,
  onOpenList: PropTypes.func.isRequired,
  onReadAll: PropTypes.func.isRequired,
};

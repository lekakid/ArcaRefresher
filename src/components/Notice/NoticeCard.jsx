import { useEffect, useId, useState, useSyncExternalStore } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  Card,
  CardActions,
  IconButton,
  Snackbar,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

import {
  clearNoticeHeight,
  getTopNoticeId,
  registerNotice,
  setNoticeHeight,
  subscribeNotice,
} from './noticeStore';

/**
 * 화면 아래 가운데에 띄우는 알림 카드. 밖을 클릭하거나 Escape를 눌러도 닫히지 않는다.
 * 열린 카드가 여럿이면 priority가 가장 높은 하나만 보인다.
 * children은 제목 아래에, content는 머리글 아래에 카드 전체 폭으로 들어간다.
 */
export default function NoticeCard({
  open,
  priority,
  icon,
  severity = 'info',
  title,
  subtitle,
  width = 340,
  children,
  content,
  actions,
  onClose,
}) {
  const id = useId();
  const topId = useSyncExternalStore(subscribeNotice, getTopNoticeId);

  useEffect(() => {
    if (!open) return undefined;
    return registerNotice(id, priority);
  }, [open, id, priority]);

  const visible = open && topId === id;
  const [card, setCard] = useState(null);

  // 스낵바가 겹치지 않도록 보이는 카드의 높이를 알린다.
  useEffect(() => {
    if (!visible || !card) return undefined;

    // offsetHeight는 등장 애니메이션의 transform에 영향받지 않는다.
    const report = () => setNoticeHeight(id, card.offsetHeight);
    report();
    const observer = new ResizeObserver(report);
    observer.observe(card);

    return () => {
      observer.disconnect();
      clearNoticeHeight(id);
    };
  }, [visible, card, id]);

  return (
    <Snackbar
      anchorOrigin={{ horizontal: 'center', vertical: 'bottom' }}
      open={visible}
    >
      <Card
        ref={setCard}
        sx={{ width, maxWidth: 'calc(100vw - 16px)' }}
        elevation={6}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 1.5,
            p: 2,
            ...(content && { alignItems: 'center', py: 1.5 }),
          }}
        >
          <Box
            sx={{
              display: 'flex',
              color: severity === 'warning' ? 'warning.main' : 'primary.main',
            }}
          >
            {icon}
          </Box>
          <Box
            sx={{
              flex: 1,
              minWidth: 0,
              wordBreak: 'keep-all',
              overflowWrap: 'anywhere',
            }}
          >
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
              {title}
            </Typography>
            {subtitle && (
              <Typography
                variant="caption"
                component="div"
                sx={{ color: 'text.secondary' }}
              >
                {subtitle}
              </Typography>
            )}
            {children && (
              <Typography
                variant="body2"
                component="div"
                sx={{ mt: 1, color: 'text.secondary' }}
              >
                {children}
              </Typography>
            )}
          </Box>
          {onClose && (
            <IconButton
              size="small"
              aria-label="닫기"
              sx={{ mt: content ? 0 : -0.5, mr: -0.5 }}
              onClick={onClose}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          )}
        </Box>
        {content}
        {actions && (
          <CardActions
            sx={{
              justifyContent: 'flex-end',
              flexWrap: 'wrap',
              px: 2,
              pt: 0,
              pb: 1.5,
            }}
          >
            {actions}
          </CardActions>
        )}
      </Card>
    </Snackbar>
  );
}

NoticeCard.propTypes = {
  open: PropTypes.bool.isRequired,
  priority: PropTypes.number.isRequired,
  icon: PropTypes.node.isRequired,
  severity: PropTypes.oneOf(['info', 'warning']),
  title: PropTypes.node.isRequired,
  subtitle: PropTypes.node,
  width: PropTypes.number,
  children: PropTypes.node,
  content: PropTypes.node,
  actions: PropTypes.node,
  onClose: PropTypes.func,
};

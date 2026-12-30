import {
  Card,
  CardActions,
  CardContent,
  Snackbar,
  Typography,
} from '@mui/material';
import PropTypes from 'prop-types';

/**
 * 화면 아래 가운데에 띄우는 알림 카드. 밖을 클릭해도 닫히지 않는다.
 */
export default function NoticeCard({ open, title, children, actions }) {
  return (
    <Snackbar
      anchorOrigin={{ horizontal: 'center', vertical: 'bottom' }}
      // 화면 맨 아래의 Snackbar와 겹치지 않게 띄운다. 가장 긴 저장 중단 알림 기준
      sx={{ bottom: { xs: 176, sm: 160 } }}
      open={open}
    >
      <Card sx={{ width: 340, maxWidth: 'calc(100vw - 16px)' }} elevation={6}>
        <CardContent>
          <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>
            {title}
          </Typography>
          {children}
        </CardContent>
        <CardActions sx={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          {actions}
        </CardActions>
      </Card>
    </Snackbar>
  );
}

NoticeCard.propTypes = {
  open: PropTypes.bool.isRequired,
  title: PropTypes.node.isRequired,
  children: PropTypes.node,
  actions: PropTypes.node,
};

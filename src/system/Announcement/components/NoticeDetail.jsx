import PropTypes from 'prop-types';
import { Box, Button, Typography } from '@mui/material';

import { formatDate } from '../func/notice';
import NoticeTitle from './NoticeTitle';

export default function NoticeDetail({ notice }) {
  const { startAt, body, link } = notice;

  return (
    <Box
      sx={{
        px: 3,
        py: 2.5,
        wordBreak: 'keep-all',
        overflowWrap: 'anywhere',
      }}
    >
      <Typography variant="h6" component="h3">
        <NoticeTitle notice={notice} />
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {formatDate(startAt)}
      </Typography>
      <Typography variant="body2" sx={{ mt: 2, whiteSpace: 'pre-line' }}>
        {body}
      </Typography>
      {link && (
        <Button
          variant="text"
          size="small"
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          sx={{ mt: 1, ml: -0.5 }}
        >
          {link.label}
        </Button>
      )}
    </Box>
  );
}

NoticeDetail.propTypes = {
  notice: PropTypes.shape({
    startAt: PropTypes.string.isRequired,
    body: PropTypes.string.isRequired,
    link: PropTypes.shape({
      label: PropTypes.string.isRequired,
      url: PropTypes.string.isRequired,
    }),
  }).isRequired,
};

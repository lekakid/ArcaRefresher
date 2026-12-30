import { useState } from 'react';
import PropTypes from 'prop-types';
import { Button, Typography } from '@mui/material';

// 버튼을 누르기 전에 보이는 최대 글자 수
const PREVIEW_LENGTH = 2000;

/** 긴 글은 앞부분만 그리고, 버튼을 눌렀을 때 전체를 그린다. */
function LongText({ text, sx }) {
  const [expanded, setExpanded] = useState(false);
  const long = text.length > PREVIEW_LENGTH;

  return (
    <>
      <Typography
        variant="body2"
        sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', ...sx }}
      >
        {long && !expanded ? `${text.slice(0, PREVIEW_LENGTH)}…` : text}
      </Typography>
      {long && (
        <Button
          size="small"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? '접기' : `전체 보기 (${text.length.toLocaleString()}자)`}
        </Button>
      )}
    </>
  );
}

LongText.propTypes = {
  text: PropTypes.string.isRequired,
  sx: PropTypes.object,
};

export default LongText;

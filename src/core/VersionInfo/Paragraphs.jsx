import PropTypes from 'prop-types';
import { DialogContentText } from '@mui/material';

/**
 * 확인 창의 내용을 문단으로 나눠 보여줍니다. 빈 값은 건너뜁니다.
 */
export default function Paragraphs({ lines }) {
  return lines.filter(Boolean).map((line) => (
    <DialogContentText key={line} sx={{ wordBreak: 'keep-all', mb: 1 }}>
      {line}
    </DialogContentText>
  ));
}

Paragraphs.propTypes = {
  lines: PropTypes.arrayOf(
    PropTypes.oneOfType([PropTypes.string, PropTypes.bool]),
  ).isRequired,
};

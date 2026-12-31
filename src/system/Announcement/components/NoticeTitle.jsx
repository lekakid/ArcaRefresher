import PropTypes from 'prop-types';
import PriorityHighIcon from '@mui/icons-material/PriorityHigh';

/** 공지 제목. 중요한 공지는 앞에 느낌표를 붙인다. */
export default function NoticeTitle({ notice }) {
  return (
    <>
      {notice.severity === 'warning' && (
        <PriorityHighIcon
          titleAccess="중요"
          sx={{
            color: 'warning.main',
            fontSize: '1.25em',
            verticalAlign: '-0.22em',
            // 아이콘 좌우의 빈 공간을 줄여 다른 제목과 시작 위치를 맞춘다
            ml: '-0.35em',
          }}
        />
      )}
      {notice.title}
    </>
  );
}

NoticeTitle.propTypes = {
  notice: PropTypes.shape({
    title: PropTypes.string.isRequired,
    severity: PropTypes.oneOf(['info', 'warning']).isRequired,
  }).isRequired,
};

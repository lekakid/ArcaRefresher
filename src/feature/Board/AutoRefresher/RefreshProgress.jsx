import PropTypes from 'prop-types';
import { Box, Tooltip } from '@mui/material';
import { styled } from '@mui/material/styles';

const StyledAnchor = styled('div')(({ pos }) => ({
  position: 'fixed',
  ...pos,
}));

const StyledRing = styled('div')(({ spinning }) => ({
  border: '6px solid #d3d3d3',
  borderTop: '6px solid #3d414d',
  borderRadius: '50%',
  width: 40,
  height: 40,
  animationName: spinning ? 'refresh-spin' : 'none',
  animationTimingFunction: 'ease-in-out',
  animationIterationCount: 1,
  '@keyframes refresh-spin': {
    '0%': {
      transform: 'rotate(0deg)',
      boxShadow: '0 0 15px #3d414d',
    },
    '5%': {
      boxShadow: '0 0 10px #3d414d',
    },
    '15%': {
      boxShadow: '0 0 0px #3d414d',
    },
    '100%': {
      transform: 'rotate(360deg)',
      boxShadow: '0 0 0px #3d414d',
    },
  },
}));

// 일시정지, 연결 상태 순으로 지금의 동작 상태를 설명한다
function getStatusText(connected, cycle, pauseReasons) {
  if (pauseReasons.length > 0) return `일시정지: ${pauseReasons.join(', ')}`;
  if (!connected) {
    return cycle ? `약 ${cycle.interval}초 간격으로 새로고침` : '곧 새로고침';
  }
  return cycle ? '새 게시물 확인, 곧 새로고침' : '새 게시물 알림 대기 중';
}

// progress 위치에서 시작해 delay 동안 나머지를 도는 애니메이션 스타일
function getSpinStyle({ delay, progress, paused }) {
  const duration = delay / (1 - progress);
  return {
    animationDuration: `${duration}ms`,
    animationDelay: `${-progress * duration}ms`,
    animationPlayState: paused ? 'paused' : 'running',
  };
}

function RefreshIndicator({ pos, placement, cycle, connected, pauseReasons }) {
  const title = (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', fontWeight: 'bold' }}>
        <Box
          component="span"
          sx={{
            width: 8,
            height: 8,
            marginRight: '6px',
            borderRadius: '50%',
            backgroundColor: connected ? '#66bb6a' : '#ff5252',
          }}
        />
        {connected ? '웹소켓 연결됨' : '웹소켓 연결 안 됨'}
      </Box>
      <div>{getStatusText(connected, cycle, pauseReasons)}</div>
    </>
  );

  // 바깥 요소는 유지해야 상태가 바뀌어도 툴팁이 닫히지 않는다.
  // 고리는 cycle마다 key를 바꿔 다시 마운트해야 애니메이션이 정해진 위치에서 시작한다
  return (
    <Tooltip
      arrow
      disableInteractive
      title={title}
      placement={placement}
      slotProps={{
        tooltip: { sx: { maxWidth: 'none', whiteSpace: 'nowrap' } },
      }}
    >
      <StyledAnchor pos={pos}>
        {/* 대기 시간은 매번 달라지므로 클래스가 쌓이지 않게 인라인 스타일로 지정 */}
        <StyledRing
          key={cycle?.id ?? 'idle'}
          spinning={Boolean(cycle)}
          style={cycle ? getSpinStyle(cycle) : undefined}
        />
      </StyledAnchor>
    </Tooltip>
  );
}

RefreshIndicator.propTypes = {
  pos: PropTypes.object,
  placement: PropTypes.oneOf(['left', 'right']),
  cycle: PropTypes.shape({
    id: PropTypes.number,
    delay: PropTypes.number,
    interval: PropTypes.number,
    progress: PropTypes.number,
    paused: PropTypes.bool,
  }),
  connected: PropTypes.bool,
  pauseReasons: PropTypes.arrayOf(PropTypes.string),
};

export default RefreshIndicator;

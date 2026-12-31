import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Box, Portal } from '@mui/material';

import { elementAt, findRoles } from '../func/findColors';

const BLUE = '#2979ff';

function rectOf(element) {
  if (!element?.isConnected) return null;

  const { left, top, width, height } = element.getBoundingClientRect();
  return { left: left - 2, top: top - 2, width: width + 4, height: height + 4 };
}

/** 사이트의 클릭과 마우스 강조를 막는 투명한 막과 선택 표시 */
export default function PickOverlay({ picked, onPick }) {
  const [hover, setHover] = useState(null);
  const [, setRevision] = useState(0);
  const frameRef = useRef(0);

  // 스크롤하거나 화면이 바뀌면 표시를 다시 그린다.
  useEffect(() => {
    const update = () => {
      setHover(null);
      setRevision((revision) => revision + 1);
    };
    // 색이나 배치가 바뀌어 요소가 움직인 경우
    const timer = setInterval(
      () => setRevision((revision) => revision + 1),
      500,
    );
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      clearInterval(timer);
      cancelAnimationFrame(frameRef.current);
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, []);

  const handleMove = ({ clientX, clientY }) => {
    cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(() => {
      const element = elementAt(clientX, clientY);
      if (element === hover?.element) return;
      if (!element) {
        setHover(null);
        return;
      }
      setHover({ element, label: findRoles(element).join(' · ') });
    });
  };

  const handleClick = (e) => {
    e.stopPropagation();
    const element = elementAt(e.clientX, e.clientY);
    if (!element) return;
    setHover(null);
    onPick(element);
  };

  const hoverRect = hover?.element !== picked && rectOf(hover?.element);
  const pickedRect = rectOf(picked);
  const boxSx = {
    position: 'fixed',
    pointerEvents: 'none',
    borderRadius: '2px',
    boxSizing: 'border-box',
    zIndex: (theme) => theme.zIndex.modal - 11,
  };

  return (
    <Portal>
      <Box
        data-theme-shield
        sx={{
          position: 'fixed',
          inset: 0,
          cursor: 'crosshair',
          zIndex: (theme) => theme.zIndex.modal - 12,
        }}
        onMouseDown={(e) => e.preventDefault()}
        onMouseMove={handleMove}
        onMouseLeave={() => setHover(null)}
        onClick={handleClick}
      />
      {hoverRect && (
        <Box
          sx={{
            ...boxSx,
            border: `2px dashed ${BLUE}`,
            bgcolor: 'rgba(41, 121, 255, 0.12)',
          }}
          style={hoverRect}
        >
          {hover.label && (
            <Box
              sx={{
                position: 'absolute',
                left: -2,
                [hoverRect.top < 24 ? 'top' : 'bottom']: '100%',
                bgcolor: BLUE,
                color: '#fff',
                fontSize: 12,
                px: 0.875,
                py: 0.125,
                whiteSpace: 'nowrap',
              }}
            >
              {hover.label}
            </Box>
          )}
        </Box>
      )}
      {pickedRect && (
        <Box
          data-theme-picked
          sx={{
            ...boxSx,
            border: `2px solid ${BLUE}`,
            boxShadow: '0 0 0 2px #fff',
          }}
          style={pickedRect}
        />
      )}
    </Portal>
  );
}

PickOverlay.propTypes = {
  picked: PropTypes.instanceOf(Element),
  onPick: PropTypes.func.isRequired,
};

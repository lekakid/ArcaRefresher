import { useLayoutEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { Box } from '@mui/material';

import DownloadPopupItem from './DownloadPopupItem';

// 현재 항목 위에 남겨 둘 여백(이전 항목이 살짝 보이는 높이)
const SCROLL_MARGIN = 72;

function isVisible(list, item) {
  return (
    item.offsetTop + item.offsetHeight > list.scrollTop &&
    item.offsetTop < list.scrollTop + list.clientHeight
  );
}

function DownloadPopupList({ length, current }) {
  const listRef = useRef(null);
  const previousRef = useRef(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    const previous = previousRef.current;
    previousRef.current = current;

    // 직전 항목이 보이지 않으면 사용자가 다른 곳을 보는 중이므로 따라가지 않는다.
    // 순번이 뒤로 돌아간 것은 새 다운로드다.
    const following =
      previous === null ||
      current < previous ||
      isVisible(list, list.children[previous]);
    if (!following) return;

    // scrollIntoView는 페이지까지 스크롤하므로 목록만 직접 옮긴다.
    list.scrollTop = list.children[current].offsetTop - SCROLL_MARGIN;
  }, [current]);

  return (
    <Box
      component="ul"
      ref={listRef}
      sx={{
        position: 'relative',
        listStyle: 'none',
        m: 0,
        px: 0,
        py: 0.5,
        maxHeight: 'min(336px, 40vh)',
        overflowY: 'auto',
        overscrollBehavior: 'contain',
      }}
    >
      {Array.from({ length }, (_, index) => (
        <DownloadPopupItem key={index} index={index} />
      ))}
    </Box>
  );
}

DownloadPopupList.propTypes = {
  length: PropTypes.number.isRequired,
  current: PropTypes.number.isRequired,
};

export default DownloadPopupList;

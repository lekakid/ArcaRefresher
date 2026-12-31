import { useCallback, useLayoutEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { IconButton, Popper, Portal } from '@mui/material';
import { styled } from '@mui/material/styles';
import CollectionsIcon from '@mui/icons-material/Collections';
import VisibilityIcon from '@mui/icons-material/Visibility';

import { ARTICLE_CONTENT } from 'constants/selector';
import RefresherIcon from 'core/ConfigMenu/internal/RefresherIcon';

// 차단한 자리를 덮는 상자. 크기에 따라 버튼과 로고 배치가 달라진다.
const Cover = styled('div')({
  position: 'relative',
  width: '100%',
  height: '100%',
  containerType: 'size',
  boxSizing: 'border-box',
  overflow: 'hidden',
  borderRadius: 4,
  border: '1px solid var(--color-bd-outer)',
  background: 'var(--color-bg-focus)',
  userSelect: 'none',

  '& .icons': {
    height: '100%',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    columnGap: 20,
  },
  '& .icons button': {
    width: 48,
    height: 48,
    padding: 10,
    boxSizing: 'border-box',
    color: 'var(--color-text)',
  },
  '& .icons button svg': {
    display: 'block',
    width: '100%',
    height: '100%',
  },
  '& .icons .label': {
    position: 'absolute',
    top: 44,
    left: '50%',
    transform: 'translateX(-50%)',
    font: '12px/16px "Malgun Gothic", sans-serif',
    whiteSpace: 'nowrap',
  },
  '& .brand': {
    position: 'absolute',
    right: 10,
    bottom: 8,
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    fontSize: 13,
    lineHeight: '18px',
    color: 'var(--color-text-muted)',
    whiteSpace: 'nowrap',
  },
  '& .brand b': { color: 'var(--color-text)' },
  '& .brand svg': { width: 18, height: 18, flex: 'none' },

  // 작은 이미지: 버튼을 위로 붙임
  '@container (max-width:257px) or (max-height:157px)': {
    '& .icons': {
      alignItems: 'start',
      columnGap: 12,
      boxSizing: 'border-box',
      paddingTop: 4,
    },
    '& .brand': { right: 6, bottom: 4, fontSize: 12 },
  },
  // 아카콘 크기
  '@container (max-width:157px) or (max-height:87px)': {
    '& .icons': { columnGap: 16, paddingTop: 2 },
    '& .icons button': { width: 30, height: 30, padding: 5 },
    '& .icons .label': {
      top: 27,
      fontSize: 10,
      lineHeight: '12px',
      letterSpacing: '-.5px',
    },
    '& .brand': {
      right: 4,
      bottom: 2,
      fontSize: 11,
      lineHeight: '14px',
      gap: 3,
    },
    '& .brand svg': { width: 14, height: 14 },
  },
  '@container (max-width:157px)': {
    '& .icons': { columnGap: 12 },
  },
  '@container (max-width:77px)': {
    '& .all, & .brand b': { display: 'none' },
  },
  '@container (max-width:43px) or (max-height:55px)': {
    '& .icons': { alignItems: 'center', paddingTop: 0 },
    '& .icons .label, & .brand': { display: 'none' },
  },
});

// 상자가 링크 안에 있어도 이동하지 않게 한다.
const preventNavigation = (e) => e.preventDefault();

// offsetParent에 의존하지 않고 화면상 위치 차이만큼 옮긴다.
function fitOver(container, target) {
  const rect = target.getBoundingClientRect();
  const { style } = container;
  // 아카콘 뮤트 등으로 이미지가 사라지면 상자도 숨긴다.
  if (!rect.width || !rect.height) {
    style.display = 'none';
    return;
  }

  style.display = '';
  style.width = `${rect.width}px`;
  style.height = `${rect.height}px`;
  const current = container.getBoundingClientRect();
  style.left = `${parseFloat(style.left) + rect.left - current.left}px`;
  style.top = `${parseFloat(style.top) + rect.top - current.top}px`;
}

function Blocker({ referenceElement, onShow, onShowAll }) {
  const [anchor, setAnchor] = useState(null);
  const [container] = useState(() => {
    const element = document.createElement('div');
    element.style.cssText = 'position:absolute;margin:0;left:0;top:0';
    return element;
  });

  // 이미지를 감싸지 않고 바로 뒤에 상자를 두어 같은 위치와 크기로 겹친다.
  useLayoutEffect(() => {
    referenceElement.insertAdjacentElement('afterend', container);
    // 클래스를 붙이면 [class$="emoticon"]로 아카콘을 찾는 기능이 깨진다.
    referenceElement.setAttribute('data-media-blocker', '');

    const fit = () => fitOver(container, referenceElement);
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(referenceElement);
    observer.observe(referenceElement.closest(ARTICLE_CONTENT));

    return () => {
      observer.disconnect();
      container.remove();
      referenceElement.removeAttribute('data-media-blocker');
    };
  }, [container, referenceElement]);

  const handleEnter = useCallback((e) => {
    setAnchor(e.currentTarget);
  }, []);

  const handleLeave = useCallback(() => {
    setAnchor(null);
  }, []);

  let thumb = '';
  if (referenceElement.nodeName === 'IMG') {
    thumb = `${referenceElement.src}&type=list`;
  } else if (
    referenceElement.nodeName === 'VIDEO' &&
    referenceElement.dataset.version === 'v1'
  ) {
    thumb = `${referenceElement.src}.gif`;
  } else if (
    referenceElement.nodeName === 'VIDEO' &&
    referenceElement.dataset.version === 'v2'
  ) {
    thumb = referenceElement.poster;
  }

  return (
    <>
      <Portal container={container}>
        <Cover onClick={preventNavigation}>
          <div className="icons">
            <IconButton
              type="button"
              aria-label="이미지 보기"
              onMouseEnter={handleEnter}
              onMouseLeave={handleLeave}
              onClick={onShow}
            >
              <VisibilityIcon />
              <span className="label">보기</span>
            </IconButton>
            {onShowAll && (
              <IconButton
                type="button"
                className="all"
                title="모든 이미지 보기"
                aria-label="모든 이미지 보기"
                onClick={onShowAll}
              >
                <CollectionsIcon />
                <span className="label">모두 보기</span>
              </IconButton>
            )}
          </div>
          <span className="brand">
            <RefresherIcon />
            <b>리프레셔</b>
          </span>
        </Cover>
      </Portal>
      <Popper open={!!anchor} anchorEl={anchor} placement="left">
        <img width={100} height={100} src={thumb} alt="" />
      </Popper>
    </>
  );
}

Blocker.propTypes = {
  referenceElement: PropTypes.object.isRequired,
  onShow: PropTypes.func.isRequired,
  onShowAll: PropTypes.func,
};

export default Blocker;

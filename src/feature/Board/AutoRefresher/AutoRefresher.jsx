import { unsafeWindow } from '$';
import { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { Box, Fade, GlobalStyles } from '@mui/material';

import { BOARD_LOADED, BOARD } from 'constants/selector';
import { EVENT_BOARD_REFRESH } from 'constants/event';
import { useLoadChecker } from 'core/LoadChecker';
import { useArcaSocket, useArcaSocketConnected } from 'core/WebSocket';

import RefreshIndicator from './RefreshProgress';
import { getNewArticle, updateBoard } from './article';
import useRefreshTimer from './useRefreshTimer';
import info from './info';

const refreshStyles = (
  <GlobalStyles
    styles={{
      '.refreshed': {
        animationName: 'refreshed-animate',
        animationDuration: '0.5s',
      },
      '@keyframes refreshed-animate': {
        '0%': {
          backgroundColor: 'var(--color-bg-focus)',
        },
        '100%': {
          backgroundColor: 'transparent',
        },
      },
    }}
  />
);

const PAUSE_MANAGEMENT = 'management';
const PAUSE_UNFOCUS = 'unfocus';
const PAUSE_API = 'api';

// 툴팁에 표시할 일시정지 이유. 순서대로 표시하며,
// 볼 수 없는 상태인 PAUSE_UNFOCUS는 제외한다
const PAUSE_REASONS = [
  [PAUSE_MANAGEMENT, '게시물 선택 중'],
  [PAUSE_API, '다른 스크립트가 멈춤'],
];

function AutoRefresher() {
  const { subscribeSocket, unsubscribeSocket } = useArcaSocket();
  const boardLoaded = useLoadChecker(BOARD_LOADED);

  const {
    enabled: featureEnabled,
    refreshOnArticle,
    progressPos,
  } = useSelector((state) => state[info.id].storage);
  const { navControlPosition, navControlItemDirection } = useSelector(
    (state) => state.SiteCustom.storage,
  );
  const [board, setBoard] = useState();
  const [pause, setPause] = useState([]);
  const mouseTimer = useRef(null); // 마우스 이동 시 동작하는 타이머
  const hiddenAt = useRef(0); // 탭을 가린 시각 (0이면 가린 적 없음)
  const connected = useArcaSocketConnected();

  // 사용 설정과 현재 페이지 조건을 모두 만족하는지 여부
  const active = useMemo(() => {
    // 기능 사용 안함
    if (!featureEnabled) return false;

    // 게시판이 로드되지 않음
    if (!boardLoaded) return false;

    // 검색 중에는 새로고침 기능 중단 (서버 부담 방지)
    const search = new URLSearchParams(window.location.search);

    // 2 페이지 이상 탐색 중인 경우 (중단)
    const page = parseInt(search.get('p'), 10);
    if (page > 1) return false;

    // 기간 검색 혹은 키워드 검색 중인 경우 (중단)
    const targetKeys = ['after', 'before', 'near', 'keyword'];
    const isKeywordSearch = targetKeys.some((key) => search.has(key));
    if (isKeywordSearch) return false;

    // 게시물 조회 중에도 새로고침을 사용한다면 허용
    if (refreshOnArticle && page === 1) return true;

    // 게시물 조회 중인 경우 (중단)
    const articleId = window.location.pathname.split('/')[3];
    if (articleId) return false;

    // 그 외
    return true;
  }, [boardLoaded, featureEnabled, refreshOnArticle]);

  // 새로고침 후 새 게시물 수를 반환한다. 실패하면 null
  const refresh = useCallback(async () => {
    const newArticles = await getNewArticle();
    if (!newArticles) return null;
    const count = updateBoard(board, newArticles, 'refreshed');
    window.dispatchEvent(new Event(EVENT_BOARD_REFRESH));
    return count;
  }, [board]);

  const isMouseMoving = useCallback(() => mouseTimer.current !== null, []);

  const { cycle, notify, restart } = useRefreshTimer({
    enabled: active && Boolean(board),
    connected,
    paused: pause.length > 0,
    refresh,
    isBusy: isMouseMoving,
  });

  useEffect(() => {
    if (!active) return undefined;
    if (!boardLoaded) return undefined;

    const boardElement = document.querySelector(BOARD);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBoard(boardElement);

    // 마우스 이동 이벤트 등록
    const handleMouse = () => {
      clearTimeout(mouseTimer.current);
      mouseTimer.current = setTimeout(() => {
        mouseTimer.current = null;
      }, 1000);
    };
    boardElement.addEventListener('mousemove', handleMouse);

    return () => boardElement.removeEventListener('mousemove', handleMouse);
  }, [boardLoaded, active]);

  // 웹 소켓 셋업
  useEffect(() => {
    if (!boardLoaded) return undefined;

    const onmessage = (type, data) => {
      if (type === 'na') notify();

      return data;
    };

    subscribeSocket(onmessage);
    return () => unsubscribeSocket(onmessage);
  }, [boardLoaded, notify, subscribeSocket, unsubscribeSocket]);

  useEffect(() => {
    if (!active) return undefined;
    if (!board) return undefined;

    // 게시물 관리를 위해 1개 이상 체크한 경우
    const onManageArticle = ({ target }) => {
      if (target.tagName !== 'INPUT') return;

      if (target.classList.contains('batch-check-all')) {
        setPause((prev) =>
          target.checked
            ? [...prev, PAUSE_MANAGEMENT]
            : prev.filter((p) => p !== PAUSE_MANAGEMENT),
        );
        return;
      }

      setPause((prev) =>
        !board.querySelector('.batch-check:checked')
          ? prev.filter((p) => p !== PAUSE_MANAGEMENT)
          : [...prev, PAUSE_MANAGEMENT],
      );
    };

    // 브라우저 탭이 최소화되는 경우
    const onFocusOut = () => {
      if (document.hidden) hiddenAt.current = Date.now();

      setPause((prev) =>
        document.hidden
          ? [...prev, PAUSE_UNFOCUS]
          : prev.filter((p) => p !== PAUSE_UNFOCUS),
      );
      if (!document.hidden) {
        const hiddenMs = hiddenAt.current ? Date.now() - hiddenAt.current : 0;
        hiddenAt.current = 0;
        restart(hiddenMs);
      }
    };

    const apiPause = () => {
      setPause((prev) =>
        prev.includes(PAUSE_API)
          ? prev.filter((p) => p !== PAUSE_API)
          : [...prev, PAUSE_API],
      );
    };

    board.addEventListener('click', onManageArticle);
    document.addEventListener('visibilitychange', onFocusOut);
    unsafeWindow.ArcaRefresher ??= {};
    unsafeWindow.ArcaRefresher.toggleRefresh = apiPause;

    return () => {
      board.removeEventListener('click', onManageArticle);
      document.removeEventListener('visibilitychange', onFocusOut);
    };
  }, [board, active, restart]);

  const pauseReasons = PAUSE_REASONS.filter(([key]) => pause.includes(key)).map(
    ([, reason]) => reason,
  );

  const samePosition = progressPos === navControlPosition;
  const pos = {
    top: progressPos.includes('top') ? '53px' : 'unset',
    bottom: progressPos.includes('bottom') ? 0 : 'unset',
    left: progressPos.includes('left') ? 0 : 'unset',
    right: progressPos.includes('right') ? 0 : 'unset',
    marginTop: `calc(1rem ${
      samePosition && navControlItemDirection.includes('row') ? '+ 50px' : ''
    })`,
    marginBottom: `calc(1rem ${
      samePosition && navControlItemDirection.includes('row') ? '+ 50px' : ''
    })`,
    marginLeft: `calc(1rem ${
      samePosition && navControlItemDirection.includes('column') ? '+ 50px' : ''
    })`,
    marginRight: `calc(1rem ${
      samePosition && navControlItemDirection.includes('column') ? '+ 50px' : ''
    })`,
  };

  return (
    <>
      {refreshStyles}
      <Fade in={active && progressPos !== 'hidden'}>
        <Box>
          <RefreshIndicator
            pos={pos}
            placement={progressPos.includes('left') ? 'right' : 'left'}
            cycle={cycle}
            connected={connected}
            pauseReasons={pauseReasons}
          />
        </Box>
      </Fade>
    </>
  );
}

export default AutoRefresher;

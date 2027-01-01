import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector, useStore } from 'react-redux';
import {
  Box,
  Button,
  CircularProgress,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  Stack,
  Switch,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

import { isTarget } from '../func/notice';
import refreshNotices from '../func/refresh';
import info from '../info';
import { $markRead, $set } from '../slice';
import useNow from '../useNow';
import ConsentView from './ConsentView';
import NoticeDetail from './NoticeDetail';
import NoticeList from './NoticeList';

function Message({ children }) {
  return (
    <Stack sx={{ alignItems: 'center', gap: 1, px: 3, py: 5 }}>
      {children}
    </Stack>
  );
}

Message.propTypes = {
  children: PropTypes.node.isRequired,
};

/** 공지사항 창의 내용. 목록과 공지 하나의 내용을 오간다. */
export default function NoticeDialogBody({ onClose }) {
  const store = useStore();
  const dispatch = useDispatch();
  const consent = useSelector(
    (state) => state[info.id].storage.consent === true,
  );
  const receive = useSelector(
    (state) => state[info.id].storage.receive === true,
  );
  const readIds = useSelector((state) => state[info.id].storage.readIds);
  const loaded = useSelector((state) => state[info.id].loaded);
  const session = useSelector((state) => state[info.id].session);
  const now = useNow();
  // 알림 카드에서 열면 그 공지의 본문부터 보여준다
  const [initialId] = useState(() => store.getState()[info.id].dialogNoticeId);
  const [detailId, setDetailId] = useState(initialId);
  const [failure, setFailure] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const contentRef = useRef(null);
  const backRef = useRef(null);
  // 목록으로 돌아올 때 되살릴 위치와 행
  const returnRef = useRef(
    initialId === null ? null : { id: initialId, scrollTop: 0 },
  );

  // 창을 열 때와 창에서 동의했을 때 한 번 요청한다
  useEffect(() => {
    if (!consent) return undefined;

    let active = true;
    refreshNotices(store).catch((error) => {
      console.warn('[Announcement] 공지 요청 실패', error);
      if (!active) return;
      const state = store.getState()[info.id];
      setFailure({ loaded: state.loaded, session: state.session });
    });
    return () => {
      active = false;
    };
  }, [consent, attempt, store]);

  // 그 뒤에 목록이 바뀌었으면 지난 실패는 보여주지 않는다
  const failed =
    !!failure && failure.loaded === loaded && failure.session === session;
  const history =
    consent && loaded
      ? loaded.notices
          .filter((item) => Date.parse(item.startAt) <= now && isTarget(item))
          .sort((a, b) => Date.parse(b.startAt) - Date.parse(a.startAt))
      : null;
  const detail = history?.find((item) => item.id === detailId);
  // 보던 공지가 삭제됐으면 목록으로 돌아간다
  if (detailId !== null && !detail) setDetailId(null);
  const showing = detail?.id ?? null;

  useLayoutEffect(() => {
    const content = contentRef.current;
    if (showing !== null) {
      content.scrollTop = 0;
      backRef.current.focus();
      return;
    }
    if (!returnRef.current) return;

    const { id, scrollTop } = returnRef.current;
    returnRef.current = null;
    content.scrollTop = scrollTop;
    const row = [...content.querySelectorAll('[data-notice-id]')].find(
      (element) => element.dataset.noticeId === id,
    );
    (row ?? content).focus({ preventScroll: true });
  }, [showing]);

  const handleSelect = (id) => {
    returnRef.current = { id, scrollTop: contentRef.current.scrollTop };
    setDetailId(id);
    dispatch($markRead(id));
  };

  const handleRetry = () => {
    setFailure(null);
    setAttempt((count) => count + 1);
  };

  const handleConsent = () => dispatch($set({ key: 'consent', value: true }));

  const handleSwitch = (event) =>
    dispatch($set({ key: 'receive', value: event.target.checked }));

  const renderList = () => {
    if (!consent) return <ConsentView />;

    return (
      <>
        {failed && (
          <Message>
            <Typography sx={{ textAlign: 'center' }}>
              공지사항을 불러오지 못했습니다.
            </Typography>
            <Button variant="outlined" onClick={handleRetry}>
              다시 시도
            </Button>
          </Message>
        )}
        {!history && !failed && (
          <Box sx={{ textAlign: 'center', py: 5 }}>
            <CircularProgress />
          </Box>
        )}
        {history?.length === 0 && !failed && (
          <Message>
            <Typography sx={{ color: 'text.secondary' }}>
              공지사항이 없습니다.
            </Typography>
          </Message>
        )}
        {history?.length > 0 && (
          <NoticeList
            notices={history}
            readIds={readIds}
            now={now}
            onSelect={handleSelect}
          />
        )}
      </>
    );
  };

  return (
    <>
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          ...(detail && { pl: 1.5 }),
        }}
      >
        {detail && (
          <IconButton
            ref={backRef}
            aria-label="목록으로"
            sx={{ my: -0.5 }}
            onClick={() => setDetailId(null)}
          >
            <ArrowBackIcon />
          </IconButton>
        )}
        공지사항
      </DialogTitle>
      <DialogContent
        ref={contentRef}
        dividers
        tabIndex={-1}
        sx={{
          p: 0,
          // 화면을 오갈 때 높이가 덜 바뀌게 하되 작은 화면에서는 넘치지 않게 한다
          minHeight: 'min(380px, calc(100vh - 200px))',
          outline: 'none',
          // 동의 안내를 가운데에 둔다
          ...(!consent && { display: 'flex', flexDirection: 'column' }),
        }}
      >
        {detail ? <NoticeDetail notice={detail} /> : renderList()}
      </DialogContent>
      <DialogActions
        sx={{
          ...(consent && !detail && { justifyContent: 'space-between', pl: 3 }),
        }}
      >
        {consent ? (
          <>
            {!detail && (
              <FormControlLabel
                sx={{ m: 0, gap: 0.5 }}
                labelPlacement="start"
                label="새 공지 알림"
                control={<Switch checked={receive} onChange={handleSwitch} />}
              />
            )}
            <Button variant="contained" onClick={onClose}>
              닫기
            </Button>
          </>
        ) : (
          <>
            <Button onClick={onClose}>닫기</Button>
            <Button variant="contained" onClick={handleConsent}>
              동의
            </Button>
          </>
        )}
      </DialogActions>
    </>
  );
}

NoticeDialogBody.propTypes = {
  onClose: PropTypes.func.isRequired,
};

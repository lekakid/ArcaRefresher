import { GM_info } from '$';
import { useCallback, useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
} from '@mui/material';

import { blockNotices } from 'components/Notice';
import { WRITE } from 'constants/selector';
import { isWritingComment } from 'func/comment';

import { compare } from '../../VersionInfo/func';
import versionInfo from '../../VersionInfo/info';
import info from '../info';
import { $set, closeConsent } from '../slice';

// 포커스가 풀리거나 댓글이 비워지는 것은 이벤트로 다 알 수 없어 주기적으로도 확인한다
const RETRY_INTERVAL = 2000;
const EDITOR_PATH = /\/(write|edit)\/?$/;

function isBusy() {
  const element = document.activeElement;
  return (
    document.visibilityState !== 'visible' ||
    !!element?.isContentEditable ||
    !!element?.matches('input, textarea, select, iframe') ||
    isWritingComment() ||
    EDITOR_PATH.test(window.location.pathname) ||
    !!document.querySelector(WRITE)
  );
}

// 변경사항 창이 열려 있거나 곧 자동으로 열리는지 확인
function selectChangeLogPending(state) {
  const { changeLog, storage } = state[versionInfo.id];
  const { type, diff } = compare(
    GM_info.script.version,
    storage.checkedVersion,
  );
  return changeLog.open || (diff > 0 && type >= storage.notiLevel);
}

/**
 * 공지 알림을 켤지 묻는 창. 답하기 전에는 닫히지 않는다.
 * 처음 한 번은 스스로 뜨고, 공지사항 창에서 켤 때는 바로 뜬다.
 */
export default function ConsentDialog({ stopped }) {
  const dispatch = useDispatch();
  const receive = useSelector((state) => state[info.id].storage.receive);
  const consentRequested = useSelector(
    (state) => state[info.id].consentRequested,
  );
  const unanswered = receive === null;
  const dialogOpen = useSelector((state) => state[info.id].dialogOpen);
  const changeLogPending = useSelector(selectChangeLogPending);
  const [ready, setReady] = useState(false);

  const waiting = unanswered && !stopped && !changeLogPending && !dialogOpen;
  const requested = consentRequested && receive !== true;
  const open = requested || (waiting && ready);

  // 다른 탭에서 켠 요청을 남겨 두면 나중에 끌 때 다시 뜬다
  useEffect(() => {
    if (consentRequested && receive === true) dispatch(closeConsent());
  }, [consentRequested, receive, dispatch]);

  useEffect(() => {
    if (!waiting || ready) return undefined;

    let timer;
    const check = () => {
      if (!isBusy()) setReady(true);
    };
    // focusout 시점에는 다음 포커스가 정해지지 않아 뒤에 확인한다
    const checkLater = () => {
      clearTimeout(timer);
      timer = setTimeout(check);
    };

    const interval = setInterval(check, RETRY_INTERVAL);
    document.addEventListener('visibilitychange', checkLater);
    document.addEventListener('focusout', checkLater);
    checkLater();

    return () => {
      clearTimeout(timer);
      clearInterval(interval);
      document.removeEventListener('visibilitychange', checkLater);
      document.removeEventListener('focusout', checkLater);
    };
  }, [waiting, ready]);

  // 알림 카드가 창을 가리지 않게 한다
  useEffect(() => {
    if (!open) return undefined;
    return blockNotices();
  }, [open]);

  const answer = useCallback(
    (value) => {
      if (value !== receive) dispatch($set({ key: 'receive', value }));
      dispatch(closeConsent());
    },
    [receive, dispatch],
  );

  return (
    // onClose가 없어 바깥 클릭과 Escape로 닫히지 않는다
    <Dialog
      open={open}
      // 공지사항 창 위에 띄운다
      sx={{ zIndex: (theme) => theme.zIndex.modal + 2 }}
      slotProps={{ paper: { sx: { width: 444, wordBreak: 'keep-all' } } }}
    >
      <DialogTitle>리프레셔 공지 알림을 켜시겠습니까?</DialogTitle>
      <DialogContent sx={{ color: 'text.secondary' }}>
        <Typography variant="body2" sx={{ mb: 2 }}>
          알림을 켜면 1분마다 공지 서버에 접속하며, 이 과정에서 IP 주소와
          브라우저 정보가 전달됩니다.
        </Typography>
        <Typography variant="body2">
          설정의 버전 정보 &gt; 공지사항에서 언제든 끌 수 있습니다.
        </Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => answer(false)}>켜지 않기</Button>
        <Button variant="contained" onClick={() => answer(true)}>
          켜기
        </Button>
      </DialogActions>
    </Dialog>
  );
}

ConsentDialog.propTypes = {
  stopped: PropTypes.bool.isRequired,
};

import { GM_info } from '$';
import { useCallback, useState } from 'react';
import PropTypes from 'prop-types';
import { Button } from '@mui/material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';

import {
  getIncompatibleData,
  resetIncompatibleData,
  restoreBackups,
} from 'store/storage';
import { ConfirmDialog, NoticeCard, NOTICE_PRIORITY, useAsk } from 'components';
import { COMMENT_LOSS_WARNING, isWritingComment } from 'func/comment';
import { getModuleName } from 'func/moduleInfo';

import Paragraphs from './Paragraphs';
import useReopenOnUnsaved from './useReopenOnUnsaved';

const DISMISS_KEY = 'AR_DATA_FORMAT_DISMISSED';

const listNames = (items) =>
  items.map(({ key }) => `[${getModuleName(key)}]`).join(', ');

// 마지막 이름의 받침에 맞는 보조사
function getTopicParticle(items) {
  const { key } = items[items.length - 1];
  const last = getModuleName(key).slice(-1);
  const code = last.charCodeAt(0) - 0xac00;
  if (code >= 0 && code <= 11171) return code % 28 ? '은' : '는';
  return '013678'.includes(last) ? '은' : '는';
}

function readDismissed(signature) {
  try {
    return sessionStorage.getItem(DISMISS_KEY) === signature;
  } catch {
    return false;
  }
}

function writeDismissed(signature) {
  try {
    sessionStorage.setItem(DISMISS_KEY, signature);
  } catch (error) {
    console.warn('[VersionInfo] 알림을 닫은 것을 기억하지 못함', error);
  }
}

function Card({ items }) {
  const [{ keys, signature, matches }] = useState(() => {
    const list = items.map(({ key }) => key);
    return {
      keys: list,
      signature: `${GM_info.script.version}:${[...list].sort().join(',')}`,
      matches: (action) => list.includes(action.type.split('/')[0]),
    };
  });
  const [closed, close] = useReopenOnUnsaved(readDismissed(signature), matches);
  const [confirm, confirmDialog] = useAsk(ConfirmDialog);

  const restorable = items.filter(
    ({ backupVersion }) => backupVersion !== null,
  );
  const missing = items.filter(({ backupVersion }) => backupVersion === null);

  const handleClose = useCallback(() => {
    writeDismissed(signature);
    close();
  }, [signature, close]);

  const confirmAction = (title, label, lines) =>
    confirm({
      title,
      content: (
        <Paragraphs
          lines={[...lines, isWritingComment() && COMMENT_LOSS_WARNING]}
        />
      ),
      buttonList: [
        { label: '취소', value: false, key: 'Escape', variant: 'text' },
        { label, value: true, variant: 'contained' },
      ],
    });

  const handleReset = async () => {
    const result = await confirmAction(
      '데이터를 초기화하시겠습니까?',
      '초기화',
      [
        `${listNames(items)} 설정을 모두 지우고 기본값으로 바꿉니다. 되돌릴 수 없습니다.`,
      ],
    );
    if (!result) return;

    resetIncompatibleData(keys);
    window.location.reload();
  };

  const handleRestore = async () => {
    const result = await confirmAction(
      '백업을 복원하시겠습니까?',
      '백업 복원',
      [
        `${listNames(restorable)} 설정이 업데이트 전 백업으로 돌아갑니다. 그 뒤에 변경한 내용은 빠집니다.`,
        missing.length > 0 &&
          `${listNames(missing)}${getTopicParticle(missing)} 백업이 없어 복원할 수 없습니다.`,
      ],
    );
    if (!result) return;

    restoreBackups(keys);
    window.location.reload();
  };

  const [first] = items;
  const others = items.length > 1 ? ` 외 ${items.length - 1}개 기능` : '';
  const subject = items.length > 1 ? '이 기능들에서' : '이 기능에서';
  const unreadable = items.filter((item) => item.unreadable);
  const update =
    restorable.length > 0
      ? '리프레셔를 업데이트하거나, 백업을 복원하거나 초기화해 주세요.'
      : '리프레셔를 업데이트하거나 데이터를 초기화해 주세요.';

  let description = `${subject} 변경한 내용은 저장되지 않습니다. ${update}`;
  if (unreadable.length === items.length) {
    description = `너무 오래되었거나 손상되어 설정을 읽지 못했습니다. 기본값으로 동작하며 변경한 내용은 저장되지 않습니다. 초기화하면 다시 저장됩니다.`;
  } else if (unreadable.length > 0) {
    description += ` ${listNames(unreadable)}${getTopicParticle(unreadable)} 너무 오래되었거나 손상되어 설정을 읽지 못해 기본값으로 동작하며, 초기화해야 다시 저장됩니다.`;
  }

  return (
    <>
      <NoticeCard
        open={!closed}
        priority={NOTICE_PRIORITY.dataFormat}
        severity="warning"
        icon={<WarningAmberIcon />}
        title={`${listNames([first])}${others}${others ? '의' : ''} 데이터에 호환성 문제가 있습니다`}
        actions={
          <>
            <Button variant="text" onClick={handleReset}>
              초기화
            </Button>
            {restorable.length > 0 && (
              <Button variant="text" onClick={handleRestore}>
                백업 복원
              </Button>
            )}
            <Button variant="contained" onClick={handleClose}>
              닫기
            </Button>
          </>
        }
      >
        {description}
      </NoticeCard>
      {confirmDialog}
    </>
  );
}

Card.propTypes = {
  items: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      backupVersion: PropTypes.number,
      unreadable: PropTypes.bool,
    }),
  ).isRequired,
};

export default function DataFormatCard() {
  // 호환 여부는 스토어를 만들 때 정해지고 새로고침 전까지 바뀌지 않는다
  const [items] = useState(getIncompatibleData);

  if (items.length === 0) return null;
  return <Card items={items} />;
}

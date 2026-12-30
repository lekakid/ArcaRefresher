import { useCallback, useEffect, useState } from 'react';
import { Button, List, ListItemButton, Typography } from '@mui/material';

import NoticeCard from './NoticeCard';
import {
  getInstances,
  getNoticedIds,
  markNoticed,
  observeInstances,
  selectInstance,
} from './lock';

const KIND_NAMES = { nightly: '나이틀리', release: '정식판' };

function getName({ kind, handler }) {
  return handler ? `${KIND_NAMES[kind]}(${handler})` : KIND_NAMES[kind];
}

// 표기가 같은 설치본은 번호를 붙인다. 새로고침해도 번호가 같도록 ID 순서로 매긴다.
function getLabel(instance, list) {
  const name = getName(instance);
  const sameIds = list
    .filter((i) => getName(i) === name)
    .map((i) => i.id)
    .sort();
  if (sameIds.length < 2) return name;
  return `${name} ${sameIds.indexOf(instance.id) + 1}`;
}

function markCurrentNoticed() {
  markNoticed(getInstances().list.map((i) => i.id));
}

function switchTo(id) {
  selectInstance(id);
  markCurrentNoticed();
  window.location.reload();
}

export default function SingleInstance() {
  const [instances, setInstances] = useState(null);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    if (import.meta.env.DEV) return undefined;

    const update = () => {
      const current = getInstances();
      const noticed = getNoticedIds();
      const needNotice =
        current.list.length > 1 &&
        current.list.some((i) => !noticed.includes(i.id));
      setInstances(needNotice ? current : null);
    };
    const disconnect = observeInstances(update);
    update();
    return disconnect;
  }, []);

  const handleConfirm = useCallback(() => {
    markCurrentNoticed();
    setInstances(null);
    setPicking(false);
  }, []);

  if (!instances) return null;

  const { list, runningId } = instances;
  const running = list.find((i) => i.id === runningId);
  const others = list.filter((i) => i.id !== runningId);
  if (!running) return null;

  const handleSwitch = () => {
    if (others.length === 1) switchTo(others[0].id);
    else setPicking(true);
  };

  return (
    <NoticeCard
      open
      title="리프레셔가 중복 설치되어 있습니다"
      actions={
        <>
          <Button onClick={handleSwitch}>다른 쪽 사용</Button>
          <Button onClick={handleConfirm}>확인</Button>
        </>
      }
    >
      <Typography variant="body2">
        지금은 {getLabel(running, list)}만 실행 중입니다. 메모와 설정은
        설치본마다 따로 저장됩니다. 하나만 남기고 삭제해 주세요.
      </Typography>
      {picking && (
        <List dense>
          {others.map((instance) => (
            <ListItemButton
              key={instance.id}
              onClick={() => switchTo(instance.id)}
            >
              {getLabel(instance, list)}
            </ListItemButton>
          ))}
        </List>
      )}
    </NoticeCard>
  );
}

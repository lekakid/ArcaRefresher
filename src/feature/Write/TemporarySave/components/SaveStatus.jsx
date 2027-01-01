import { useSyncExternalStore } from 'react';
import { useSelector } from 'react-redux';
import { Typography } from '@mui/material';

import { isSaveBlocked, subscribeSaveBlocked } from 'store/storage';

import info from '../info';
import { formatSavedAt, getSavedAt } from '../time';

const getBlocked = () => isSaveBlocked(info.id);

export default function SaveStatus() {
  const blocked = useSyncExternalStore(subscribeSaveBlocked, getBlocked);
  const { autoSaveTime, tempArticleList } = useSelector(
    (state) => state[info.id].storage,
  );
  const { currentSlot } = useSelector((state) => state[info.id]);

  const article = currentSlot ? tempArticleList[currentSlot] : undefined;
  const interval = `${autoSaveTime / 60}분마다`;

  let text;
  if (blocked) {
    text = '저장할 수 없음 · 새로고침이 필요합니다';
  } else if (article) {
    const time = formatSavedAt(getSavedAt(currentSlot, article));
    const auto = autoSaveTime ? `${interval} 자동 저장` : '자동 저장 꺼짐';
    text = `${time} 저장됨 · ${auto}`;
  } else {
    text = '아직 저장하지 않음';
    if (autoSaveTime) text += ` · 한 번 저장하면 ${interval} 자동 저장됩니다`;
  }

  return (
    <Typography
      variant="body2"
      sx={{ color: blocked ? 'error.main' : 'text.secondary' }}
    >
      {text}
    </Typography>
  );
}

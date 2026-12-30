import { GM_info } from '$';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { disableStorageSync } from 'store/storage';

import ChangeLogDialog from './ChangeLogDialog';
import DataFormatCard from './DataFormatCard';
import StorageStoppedCard from './StorageStoppedCard';
import info from './info';
import { $setCheckedVersion, $setLastVersion } from './slice';
import { compare } from './func';
import useAutoChangeLog from './useAutoChangeLog';

export default function VersionInfo() {
  const dispatch = useDispatch();
  const { lastVersion, checkedVersion, notiLevel } = useSelector(
    (state) => state[info.id].storage,
  );
  const [initialized, setInitialized] = useState(false);
  const [stopped, setStopped] = useState(false);

  const { type, diff } = compare(GM_info.script.version, checkedVersion);
  const updated = diff > 0 && type >= notiLevel;

  useEffect(() => {
    // 최초 렌더 시(창을 처음 켰을 때) 마지막으로 로드된 버전 저장
    dispatch($setLastVersion(GM_info.script.version));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setInitialized(true);
  }, [dispatch]);

  useEffect(() => {
    if (!initialized) return;

    // 마지막으로 로드 된 탭의 스크립트 버전과 탭의 스크립트 버전이 불일치
    if (lastVersion !== GM_info.script.version) {
      // 데이터 동기화 중단
      disableStorageSync();
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStopped(true);
    }
  }, [initialized, lastVersion]);

  // 알리지 않는 버전 변화(다운그레이드, 알림 수준 미달)는 바로 확인 처리한다
  useEffect(() => {
    // 다른 버전의 탭이 열린 뒤에는 그 탭의 확인 버전을 덮어쓰지 않는다
    if (lastVersion !== GM_info.script.version) return;
    if (diff === 0 || updated) return;

    dispatch($setCheckedVersion(GM_info.script.version));
  }, [lastVersion, diff, updated, dispatch]);

  useAutoChangeLog(
    updated,
    lastVersion === GM_info.script.version,
    checkedVersion,
  );

  return (
    <>
      <StorageStoppedCard stopped={stopped} />
      <DataFormatCard />
      <ChangeLogDialog />
    </>
  );
}

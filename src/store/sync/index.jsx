// 병합 결과와 스토어를 잇는다.
import {
  flushPendingWrites,
  getModifiedTimes,
  isSaveBlocked,
  setModifiedTimes,
} from '../storage';
import { getTargetKeys, isEqual } from './merge';
import { getModules } from './registry';

export * from './autoChoice';
export * from './merge';
export * from './registry';
export * from './rules';

const pick = (storage, keys) =>
  Object.fromEntries(
    keys
      .filter((key) => Object.hasOwn(storage, key))
      .map((key) => [key, storage[key]]),
  );

// 동기화 대상이고 저장이 막히지 않은 모듈. all이면 대상이 아닌 모듈도 포함한다.
const getAvailableModules = (all) =>
  getModules().filter(({ id, sync }) => (all || sync) && !isSaveBlocked(id));

/**
 * 스토어에서 동기화할 설정을 가져옵니다.
 */
export function getLocalModules(state, { all = false } = {}) {
  const times = getModifiedTimes();

  return Object.fromEntries(
    getAvailableModules(all)
      .filter(({ id }) => state[id]?.storage)
      .map((module) => [
        module.id,
        {
          version: module.defaultStorage.version || 0,
          storage: structuredClone(
            pick(state[module.id].storage, getTargetKeys(module)),
          ),
          ...(Object.hasOwn(times, module.id) && {
            modifiedAt: times[module.id],
          }),
        },
      ]),
  );
}

/**
 * 병합 결과를 스토어에 반영합니다. 값이 달라진 모듈만 바꿉니다.
 * keepTimes면 바꾼 모듈의 수정 시각을 결과의 시각으로 남깁니다.
 */
export function applyModules(
  dispatch,
  modules,
  { keepTimes = false, all = false } = {},
) {
  const times = {};
  dispatch((thunkDispatch, getState) => {
    const state = getState();
    getAvailableModules(all).forEach((module) => {
      const { id, defaultStorage } = module;
      if (!Object.hasOwn(modules, id) || !state[id]?.storage) return;

      const { version, storage, modifiedAt } = modules[id];
      if ((version || 0) !== (defaultStorage.version || 0)) return;

      const payload = pick(storage, getTargetKeys(module));
      const current = pick(state[id].storage, Object.keys(payload));
      if (isEqual(current, payload)) return;

      thunkDispatch({
        type: `${id}/$replace`,
        payload: structuredClone(payload),
      });
      times[id] = modifiedAt;
    });
  });
  // 동기화 기록보다 늦게 저장되면, 그 사이 탭이 죽었을 때 받은 항목을 지운 것으로 오해한다.
  flushPendingWrites();
  if (keepTimes) setModifiedTimes(times);
}

import { createSlice } from '@reduxjs/toolkit';

import { getValue } from './storage';
import { registerModule } from './sync/registry';

/**
 * 저장할 설정이 있는 slice를 만듭니다.
 *
 * 값을 그대로 바꾸는 `$set` 리듀서가 포함되어 있어, 설정 메뉴의 Row에 `name`만 지정하면
 * 리듀서를 따로 작성하지 않아도 됩니다. 설정을 통째로 바꾸는 `$replace`도 포함됩니다.
 * @param {FeatureInfo} info                모듈 정보
 * @param {Object}      options
 * @param {Object}      options.defaultStorage  저장할 설정의 기본값
 * @param {function}    [options.updater]       데이터 업데이트 함수
 * @param {Object}      [options.initialState]  저장하지 않는 화면 제어용 상태
 * @param {Object}      [options.reducers]      추가 리듀서
 * @param {Object}      [options.sync]          동기화 설정. 없으면 동기화하지 않음
 * @param {string[]}    [options.sync.exclude]  동기화하지 않는 키
 * @param {Object}      [options.sync.rules]    키별 병합 규칙. 없는 키는 통째로 비교
 * @param {function}    [options.sync.normalize] 병합 결과의 어긋난 참조를 고치는 함수
 * @return {{ actions: Object, entry: Array }}  액션과 스토어 등록 정보
 */
export default function createConfigSlice(
  info,
  { defaultStorage, updater, initialState, reducers, sync },
) {
  registerModule({ id: info.id, defaultStorage, updater, sync });

  const slice = createSlice({
    name: info.id,
    initialState: {
      ...initialState,
      storage: getValue(info.id, defaultStorage, updater),
    },
    reducers: {
      $set(state, action) {
        const { key, value } = action.payload;
        // 다른 버전의 탭에서 온 모르는 설정은 무시
        if (!(key in defaultStorage)) {
          if (import.meta.env.DEV) {
            console.warn(
              `[${info.id}] '${key}' 설정이 defaultStorage에 없습니다.`,
            );
          }
          return;
        }
        state.storage[key] = value;
      },
      $replace(state, action) {
        Object.entries(action.payload).forEach(([key, value]) => {
          if (Object.hasOwn(defaultStorage, key)) state.storage[key] = value;
        });
      },
      ...reducers,
    },
  });

  return { actions: slice.actions, entry: [info.id, slice.reducer] };
}

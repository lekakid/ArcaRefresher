import { createSlice } from '@reduxjs/toolkit';

import { getValue } from './storage';

/**
 * 저장할 설정이 있는 slice를 만듭니다.
 *
 * 값을 그대로 바꾸는 `$set` 리듀서가 포함되어 있어, 설정 메뉴의 Row에 `name`만 지정하면
 * 리듀서를 따로 작성하지 않아도 됩니다.
 * @param {FeatureInfo} info                모듈 정보
 * @param {Object}      options
 * @param {Object}      options.defaultStorage  저장할 설정의 기본값
 * @param {function}    [options.updater]       데이터 업데이트 함수
 * @param {Object}      [options.initialState]  저장하지 않는 화면 제어용 상태
 * @param {Object}      [options.reducers]      추가 리듀서
 * @return {{ actions: Object, entry: Array }}  액션과 스토어 등록 정보
 */
export default function createConfigSlice(
  info,
  { defaultStorage, updater, initialState, reducers },
) {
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
      ...reducers,
    },
  });

  return { actions: slice.actions, entry: [info.id, slice.reducer] };
}

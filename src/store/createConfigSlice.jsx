import { createSlice } from '@reduxjs/toolkit';

import { getValue } from './storage';
import { registerModule } from './sync/registry';

/**
 * 저장할 설정이 있는 slice를 만듭니다.
 *
 * 값을 그대로 바꾸는 `$set` 리듀서가 포함되어 있어, 설정 메뉴의 Row에 `name`만 지정하면
 * 리듀서를 따로 작성하지 않아도 됩니다. 설정을 통째로 바꾸는 `$replace`와 제거된 설정을 지우는
 * `$removeKeys`도 포함됩니다.
 * @param {FeatureInfo} info                모듈 정보
 * @param {Object}      options
 * @param {Object}      options.defaultStorage  저장할 설정의 기본값
 * @param {Object[]}    [options.migrations]    이전 버전의 저장값을 바꾸는 단계. 순서대로 적습니다.
 *   `{ from, to, since, sources, migrate }` 형식이며 저장 버전 v가 from <= v < to이면
 *   `migrate(storage, sources)`의 결과를 버전 to로 씁니다. to를 생략하면 from + 1,
 *   since는 그 변환을 배포하는 버전입니다. sources는 함께 읽을 다른 저장 키이며,
 *   storage가 없고 sources만 있으면 storage는 undefined입니다.
 * @param {number}      [options.minVersion]    변환 없이 읽을 수 있는 버전의 하한. 이보다 낮으면 읽지 않음
 * @param {Object}      [options.initialState]  저장하지 않는 화면 제어용 상태
 * @param {Object}      [options.reducers]      추가 리듀서
 * @param {Object}      [options.sync]          동기화 설정. 없으면 동기화하지 않음
 * @param {string[]}    [options.sync.exclude]  동기화하지 않는 키
 * @param {Object}      [options.sync.rules]    키별 병합 규칙. 없는 키는 통째로 비교
 * @param {function}    [options.sync.normalize] 병합 결과의 어긋난 참조를 고치는 함수
 * @param {Object}      [options.stats]         동의한 이용자가 익명으로 보내는 통계 항목. 적지 않은 것은
 *   보내지 않으며, 여기 적은 이름은 '보낼 내용' 창에 보입니다. 이용자가 입력한 값은 넣지 않습니다.
 * @param {Object}      [options.stats.set]     저장 키별 이름. 켬/끔이면 문자열, 선택지면
 *   `[이름, { 저장값: 선택지 이름 }]`. 선택지에 없는 값은 보내지 않습니다.
 * @param {Object}      [options.stats.has]     키별 `[이름, (storage, state) => boolean]`.
 *   만들어 둔 것이 있는지만 보냅니다.
 * @param {Object}      [options.stats.use]     키별 이름. `store/usage`의 `markUsed`로 기록합니다.
 * @param {boolean}     [options.portable]      false면 설정 파일로 내보내거나 가져오지 않습니다.
 *   이용자가 이 브라우저에서 직접 답해야 하는 동의에 씁니다.
 * @return {{ actions: Object, entry: Array }}  액션과 스토어 등록 정보
 */
export default function createConfigSlice(
  info,
  {
    defaultStorage,
    migrations,
    minVersion,
    initialState,
    reducers,
    sync,
    stats,
    portable,
  },
) {
  registerModule({
    id: info.id,
    name: info.name,
    defaultStorage,
    migrations,
    minVersion,
    sync,
    stats,
    portable,
  });

  const slice = createSlice({
    name: info.id,
    initialState: {
      ...initialState,
      storage: getValue(info.id, defaultStorage, { migrations, minVersion }),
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
      // payload는 지울 키 배열. 지금 쓰는 설정은 지우지 않는다.
      $removeKeys(state, action) {
        action.payload.forEach((key) => {
          if (!Object.hasOwn(defaultStorage, key)) delete state.storage[key];
        });
      },
      ...reducers,
    },
  });

  return { actions: slice.actions, entry: [info.id, slice.reducer] };
}

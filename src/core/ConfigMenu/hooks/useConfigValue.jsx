import { createContext, useCallback, useContext } from 'react';
import { useSelector } from 'react-redux';

// 현재 설정 메뉴의 모듈 id
export const ConfigIdContext = createContext(null);

/**
 * Row가 다룰 설정 값과 액션을 가져옵니다.
 *
 * `name`이 있으면 현재 설정 메뉴의 저장소에서 해당 설정을 찾아 연결하고,
 * 없으면 받은 `value`와 `action`을 그대로 돌려줍니다.
 * @param {Object}   props
 * @param {string}   [props.name]     설정 이름(defaultStorage의 키)
 * @param {*}        [props.value]    직접 지정한 값
 * @param {function} [props.action]   직접 지정한 액션 생성 함수
 * @return {[*, function]}            [값, 액션 생성 함수]
 */
export default function useConfigValue({ name, value, action }) {
  const id = useContext(ConfigIdContext);
  const stored = useSelector((state) =>
    name ? state[id]?.storage?.[name] : undefined,
  );

  const setAction = useCallback(
    (next) => ({ type: `${id}/$set`, payload: { key: name, value: next } }),
    [id, name],
  );

  if (!name) return [value, action];
  if (import.meta.env.DEV && stored === undefined) {
    console.warn(`[${id}] '${name}' 설정이 defaultStorage에 없습니다.`);
  }
  return [stored, setAction];
}

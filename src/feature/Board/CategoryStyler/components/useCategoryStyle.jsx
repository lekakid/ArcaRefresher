import { useCallback, useMemo } from 'react';
import { useDispatch, useSelector, useStore } from 'react-redux';

import { useContent } from 'core/ContentCollector';

import { $setCategoryStyle } from '../slice';
import info from '../info';
import { DEFAULT_STYLE } from './fields';

/**
 * 현재 채널의 글머리 스타일을 읽고 바꿉니다.
 * @param {string} id   글머리 id
 */
export default function useCategoryStyle(id) {
  const dispatch = useDispatch();
  const store = useStore();
  const { channel } = useContent();
  const saved = useSelector(
    (state) => state[info.id].storage.color[channel.id]?.[id],
  );

  const style = useMemo(() => ({ ...DEFAULT_STYLE, ...saved }), [saved]);
  const styled = Object.keys(DEFAULT_STYLE).some((key) => style[key]);

  const update = useCallback(
    (patch) => {
      // 색상은 늦게 전달되므로, 렌더링할 때의 값이 아닌 지금 저장된 값에 덮어쓴다.
      const current = store.getState()[info.id].storage.color[channel.id]?.[id];
      dispatch(
        $setCategoryStyle({
          channel: channel.id,
          category: id,
          value: { ...DEFAULT_STYLE, ...current, ...patch },
        }),
      );
    },
    [channel.id, dispatch, id, store],
  );

  return { style, styled, update };
}

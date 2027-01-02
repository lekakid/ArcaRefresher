import { useLayoutEffect, useMemo } from 'react';
import ReactDOM from 'react-dom';
import { useSelector } from 'react-redux';

import { BOARD_ITEMS, BOARD, BOARD_IN_ARTICLE } from 'constants/selector';
import { EVENT_BOARD_REFRESH } from 'constants/event';
import { useContent } from 'core/ContentCollector';

import { getContrastYIQ } from '../color';
import info from '../info';

// 지정한 스타일을 게시판에 적용하는 스타일시트
export default function StyleSheet() {
  const { channel, category } = useContent();

  const { color } = useSelector((state) => state[info.id].storage);

  const keyMap = useMemo(() => {
    if (!category) return null;

    const entries = Object.values(category.id2NameMap).map((value, index) => [
      value,
      `${index}`.padStart(2, '0'),
    ]);

    return Object.fromEntries(entries);
  }, [category]);

  useLayoutEffect(() => {
    if (!keyMap) return undefined;

    const container = document.querySelector(`${BOARD}, ${BOARD_IN_ARTICLE}`);
    container.classList.add('ARColor');

    const colorize = () => {
      container.querySelectorAll(BOARD_ITEMS).forEach((a) => {
        const badge = a.querySelector('.badge')?.textContent || '글머리없음';
        if (keyMap[badge]) a.classList.add(`color-${keyMap[badge]}`);
      });
    };

    colorize();
    window.addEventListener(EVENT_BOARD_REFRESH, colorize);

    return () => {
      window.removeEventListener(EVENT_BOARD_REFRESH, colorize);
    };
  }, [keyMap]);

  if (!color[channel.id]) return null;
  const stylesheet = Object.entries(color[channel.id]).map(([key, value]) => {
    const { badge, bgcolor, bold, through, disableVisited } = value;

    const colorKey = keyMap?.[category.id2NameMap?.[key]];
    if (!colorKey) return '';

    return `.ARColor .color-${colorKey} {
        ${bgcolor ? `background-color: ${bgcolor} !important;` : ''}
        ${bgcolor ? `color: ${getContrastYIQ(bgcolor)};` : ''}
        ${bold ? 'font-weight: bold;' : ''}
        ${through ? 'text-decoration: line-through;' : ''}
      }
      .ARColor .color-${colorKey}:visited {
        ${
          disableVisited
            ? `color: ${
                bgcolor ? getContrastYIQ(bgcolor) : 'var(--color-text-color)'
              } !important;`
            : ''
        }
      }
      .ARColor .color-${colorKey} .badge {
        ${badge ? `background-color: ${badge} !important;` : ''}
        ${badge ? `border: 1px solid ${badge} !important;` : ''}
        ${badge ? `color: ${getContrastYIQ(badge)} !important` : ''}
      }`;
  });

  return ReactDOM.createPortal(<style>{stylesheet}</style>, document.head);
}

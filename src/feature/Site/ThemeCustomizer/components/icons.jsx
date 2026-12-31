import { SvgIcon } from '@mui/material';

// 패널 위치 아이콘. 창 모양 안에 패널이 놓이는 자리를 채운다.
function createPositionIcon(rect) {
  return function PositionIcon(props) {
    return (
      <SvgIcon viewBox="0 0 18 18" {...props}>
        <rect
          x="1.7"
          y="2.7"
          width="14.6"
          height="12.6"
          rx="1.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <rect {...rect} />
      </SvgIcon>
    );
  };
}

export const POSITIONS = [
  {
    value: 'float',
    label: '떠 있는 창',
    Icon: createPositionIcon({ x: 8.5, y: 7.5, width: 5.5, height: 5.5 }),
  },
  {
    value: 'left',
    label: '왼쪽 고정',
    Icon: createPositionIcon({ x: 2, y: 3, width: 5.5, height: 12 }),
  },
  {
    value: 'right',
    label: '오른쪽 고정',
    Icon: createPositionIcon({ x: 10.5, y: 3, width: 5.5, height: 12 }),
  },
  {
    value: 'bottom',
    label: '아래 고정',
    Icon: createPositionIcon({ x: 2, y: 10, width: 14, height: 5 }),
  },
];

import { useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import PropTypes from 'prop-types';
import {
  Box,
  ButtonBase,
  CircularProgress,
  Popper,
  Tooltip,
} from '@mui/material';
import AssignmentIcon from '@mui/icons-material/Assignment';
import AssignmentLateIcon from '@mui/icons-material/AssignmentLate';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import CheckIcon from '@mui/icons-material/Check';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import PriorityHighIcon from '@mui/icons-material/PriorityHigh';

import { isPending } from '../slice';
import info from '../info';
import { getRatio } from './popupStyle';
import { getElement, retryImage } from '../func/saveQueue';

// 이미지 가장자리와의 간격
const GAP = 8;
// 사이트 상단 메뉴에 가리지 않게 화면 위쪽에 두는 여백
const TOP_PADDING = 64;
const MB = 1024 * 1024;

const ICONS = {
  save: { wait: MoreHorizIcon, ok: CheckIcon, fail: PriorityHighIcon },
  copy: {
    wait: AssignmentIcon,
    get: AssignmentIcon,
    retry: AssignmentIcon,
    ok: AssignmentTurnedInIcon,
    fail: AssignmentLateIcon,
  },
};

// 0.1MB보다 작은 파일은 KB로 보여준다. (진행 팝업과 같은 형식)
function formatSize(bytes, reference = bytes) {
  return reference < MB / 10
    ? `${(bytes / 1024).toFixed(0)}KB`
    : `${(bytes / MB).toFixed(1)}MB`;
}

function formatProgress(loaded, total) {
  if (!(total > 0)) return formatSize(loaded);

  const current = formatSize(loaded, total).replace(/[KM]B$/, '');
  const percent = Math.floor(getRatio(loaded, total) * 100);
  return `${current} / ${formatSize(total)} (${percent}%)`;
}

function getText({ kind, status, loaded, total }) {
  const copy = kind === 'copy';

  switch (status) {
    case 'get':
      return `받는 중 · ${formatProgress(loaded, total)}`;
    case 'retry':
      return '연결이 끊겨 다시 시도하는 중';
    case 'ok':
      return copy ? '클립보드에 복사했습니다' : '저장했습니다';
    case 'fail':
      return copy
        ? '클립보드에 복사하지 못했습니다. 누르면 다시 시도합니다.'
        : '이미지를 받지 못했습니다. 누르면 다시 시도합니다.';
    default:
      return '대기 중';
  }
}

function Indicator({ save }) {
  const { id, kind, status, loaded, total } = save;
  const Icon = ICONS[kind][status];
  const text = getText(save);
  const failed = status === 'fail';

  // 전체 크기를 모르면 받는 동안 돌아가는 링을 보여준다.
  const indeterminate = isPending(save) && status !== 'wait' && !(total > 0);
  let value = total > 0 ? getRatio(loaded, total) * 100 : 0;
  if (status === 'ok') value = 100;

  const handleClick = (event) => {
    // 아래 이미지의 클릭 동작이 실행되지 않게 한다.
    event.preventDefault();
    event.stopPropagation();
    if (failed) retryImage(id);
  };

  return (
    <Tooltip title={text} placement="left" disableInteractive>
      <ButtonBase
        aria-label={text}
        disableRipple={!failed}
        onClick={handleClick}
        sx={{
          width: 32,
          height: 32,
          borderRadius: '50%',
          color: '#fff',
          backgroundColor: failed ? 'error.dark' : 'rgba(0, 0, 0, 0.65)',
          boxShadow: 2,
          cursor: failed ? 'pointer' : 'default',
          '&.Mui-focusVisible': { outline: '2px solid #fff' },
          '@media (prefers-reduced-motion: reduce)': {
            '& *': { animation: 'none', transition: 'none' },
          },
        }}
      >
        <CircularProgress
          aria-hidden
          color="inherit"
          size={28}
          thickness={4}
          variant={indeterminate ? 'indeterminate' : 'determinate'}
          value={indeterminate ? undefined : value}
          enableTrackSlot
          sx={{ position: 'absolute', top: 2, left: 2 }}
        />
        {Icon && <Icon sx={{ fontSize: 18 }} />}
      </ButtonBase>
    </Tooltip>
  );
}

Indicator.propTypes = {
  save: PropTypes.shape({
    id: PropTypes.string.isRequired,
    kind: PropTypes.oneOf(['save', 'copy']).isRequired,
    status: PropTypes.oneOf(['wait', 'get', 'retry', 'ok', 'fail']).isRequired,
    loaded: PropTypes.number.isRequired,
    total: PropTypes.number,
  }).isRequired,
};

// 이미지 안쪽 오른쪽 위에 두고, 스크롤해도 이미지 밖으로는 나가지 않게 한다.
const MODIFIERS = [
  { name: 'flip', enabled: false },
  {
    name: 'offset',
    options: { offset: ({ popper }) => [-GAP, -(popper.height + GAP)] },
  },
  {
    name: 'preventOverflow',
    options: {
      altAxis: true,
      tether: false,
      padding: { top: TOP_PADDING, right: GAP, bottom: GAP, left: GAP },
    },
  },
  {
    name: 'keepInsideImage',
    enabled: true,
    phase: 'main',
    requires: ['preventOverflow'],
    fn({ state }) {
      const { reference, popper } = state.rects;
      const offsets = state.modifiersData.popperOffsets;
      offsets.y = Math.min(
        offsets.y,
        reference.y + reference.height - popper.height - GAP,
      );
    },
  },
  { name: 'hide', enabled: true },
];

function IndicatorGroup({ element, saves }) {
  const popperRef = useRef(null);

  // 다른 이미지가 늦게 로드되는 등 배치가 바뀌면 위치를 다시 잡는다.
  useEffect(() => {
    const observer = new ResizeObserver(() => popperRef.current?.update());
    observer.observe(element);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, [element]);

  // 표시 개수가 바뀌면 너비가 달라지므로 위치를 다시 잡는다.
  useEffect(() => {
    popperRef.current?.update();
  }, [saves.length]);

  return (
    <Popper
      open
      anchorEl={element}
      placement="top-end"
      modifiers={MODIFIERS}
      popperRef={popperRef}
      sx={{
        zIndex: (theme) => theme.zIndex.speedDial,
        '&[data-popper-reference-hidden]': { visibility: 'hidden' },
      }}
    >
      <Box sx={{ display: 'flex', gap: '6px' }}>
        {saves.map((save) => (
          <Indicator key={save.kind} save={save} />
        ))}
      </Box>
    </Popper>
  );
}

IndicatorGroup.propTypes = {
  element: PropTypes.instanceOf(Element).isRequired,
  saves: PropTypes.arrayOf(PropTypes.object).isRequired,
};

// 이미지 요소마다 고정된 key를 쓴다.
const elementKeys = new WeakMap();
let lastKey = 0;

function getKey(element) {
  if (!elementKeys.has(element)) {
    lastKey += 1;
    elementKeys.set(element, lastKey);
  }
  return elementKeys.get(element);
}

export default function SaveIndicator() {
  const saves = useSelector((state) => state[info.id].saves);

  const groups = new Map();
  saves.forEach((save) => {
    const element = getElement(save.id);
    if (!element?.isConnected) return;

    if (!groups.has(element)) groups.set(element, []);
    // 저장 표시를 오른쪽에 둔다.
    if (save.kind === 'save') groups.get(element).push(save);
    else groups.get(element).unshift(save);
  });

  return [...groups].map(([element, items]) => (
    <IndicatorGroup key={getKey(element)} element={element} saves={items} />
  ));
}

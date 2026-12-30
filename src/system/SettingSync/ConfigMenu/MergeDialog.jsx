import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  Button,
  ButtonGroup,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';

import { blockNotices } from 'component/Notice';

import { getModuleName } from './messages';

const SOURCES = {
  drive: {
    name: 'Drive',
    title: '동기화할 내용 선택',
    submit: '동기화',
    description: '현재 설정과 Drive의 설정이 다른 기능입니다.',
  },
  file: {
    name: '파일',
    title: '가져올 내용 선택',
    submit: '가져오기',
    description: '현재 설정과 설정 파일(setting.txt)의 내용이 다른 기능입니다.',
  },
};

// 처음 선택은 추천값이다. 추천이 없으면 비워 둔다.
const getRecommended = (items) =>
  Object.fromEntries(
    items
      .filter(({ recommended }) => recommended)
      .map(({ id, recommended }) => [id, recommended]),
  );

function getDiffParts({ added, removed, changed, settings, reordered }) {
  const counts = [
    added && `${added}개 추가`,
    removed && `${removed}개 삭제`,
    changed && `${changed}개 수정`,
  ].filter(Boolean);
  const others = [
    settings && `설정 ${settings}개 변경`,
    reordered && '순서 변경',
  ].filter(Boolean);
  return { counts, others };
}

// 항목 수가 없으면 '현재 설정 2개 변경', 'Drive의 설정 2개 변경'처럼 쓴다.
function describeSide(diff, side) {
  const { counts, others } = getDiffParts(diff);
  if (counts.length > 0) {
    const prefix = side === 'local' ? '현재 설정에' : 'Drive에';
    return `${prefix} ${[...counts, ...others].join(', ')}`;
  }
  if (others.length === 0) {
    return side === 'local' ? '현재 설정은 그대로' : 'Drive는 그대로';
  }
  if (diff.settings && !diff.reordered) {
    return side === 'local'
      ? `현재 설정 ${diff.settings}개 변경`
      : `Drive의 설정 ${diff.settings}개 변경`;
  }
  const prefix = side === 'local' ? '현재 설정의' : 'Drive의';
  return `${prefix} ${others.join(', ')}`;
}

function describeEffect(effect, source) {
  if (source === 'drive') {
    return `${describeSide(effect.local, 'local')} · ${describeSide(effect.remote, 'remote')}`;
  }
  const { counts, others } = getDiffParts(effect.local);
  return [...counts, ...others].join(', ') || '바뀌지 않음';
}

const formatTime = (time) =>
  time
    ? new Date(time).toLocaleString('ko-KR', {
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '기록 없음';

const QUESTIONS = {
  conflict: '양쪽에서 모두 바뀌었습니다. 사용할 설정을 골라 주세요.',
  bulk: '항목이 많이 지워져 확인이 필요합니다. 사용할 설정을 골라 주세요.',
  noBase:
    '지난 동기화 기록이 없어 자동으로 정할 수 없습니다. 사용할 설정을 골라 주세요.',
};

function MergeItem({ item, source, value, onChange }) {
  const { id, options, modifiedAt, reason } = item;
  const name = getModuleName(id);
  const sides = [
    ['merge', '합치기'],
    ['local', '현재 설정'],
    ['remote', SOURCES[source].name],
  ].filter(([side]) => options[side]);

  return (
    <Box sx={{ py: 1.5, borderTop: 1, borderColor: 'divider' }}>
      <Stack
        sx={{
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'stretch', sm: 'center' },
          justifyContent: 'space-between',
          gap: 1,
        }}
      >
        <Typography variant="body2">{name}</Typography>
        <ToggleButtonGroup
          exclusive
          size="small"
          value={value ?? null}
          aria-label={`${name}에 사용할 설정`}
          onChange={(e, side) => side && onChange(id, side)}
        >
          {sides.map(([side, label]) => (
            <ToggleButton
              key={side}
              value={side}
              aria-label={`${name}: ${label}`}
              sx={{
                flex: { xs: 1, sm: '0 0 auto' },
                py: 0.5,
                textTransform: 'none',
                '&.Mui-selected, &.Mui-selected:hover': {
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText',
                },
              }}
            >
              {label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Stack>
      <Typography
        variant="body2"
        sx={{ mt: 0.75, color: value ? 'text.secondary' : 'error.main' }}
      >
        {value
          ? describeEffect(options[value], source)
          : QUESTIONS[reason ?? 'conflict']}
      </Typography>
      {source === 'drive' && (
        <Typography variant="caption" sx={{ color: 'text.secondary' }}>
          마지막 수정: 현재 설정 {formatTime(modifiedAt.local)} · Drive{' '}
          {formatTime(modifiedAt.remote)}
        </Typography>
      )}
    </Box>
  );
}

const itemShape = PropTypes.shape({
  id: PropTypes.string.isRequired,
  options: PropTypes.shape({
    merge: PropTypes.object,
    local: PropTypes.object.isRequired,
    remote: PropTypes.object.isRequired,
  }).isRequired,
  recommended: PropTypes.oneOf(['merge', 'local', 'remote']),
  modifiedAt: PropTypes.shape({
    local: PropTypes.number,
    remote: PropTypes.number,
  }).isRequired,
  // 자동 동기화가 켜진 상태에서 정하지 못한 이유
  reason: PropTypes.oneOf(['conflict', 'bulk', 'noBase']),
});

const sourceType = PropTypes.oneOf(['drive', 'file']).isRequired;

MergeItem.propTypes = {
  item: itemShape.isRequired,
  source: sourceType,
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
};

function MergeDialogBody({ items, source, onSubmit, onCancel }) {
  // 알림 카드가 창을 가리지 않게 한다
  useEffect(() => blockNotices(), []);

  const [state, setState] = useState(() => ({
    items,
    choices: getRecommended(items),
  }));
  // 그사이 설정이 바뀌어 다시 물으면 처음부터 고른다
  if (state.items !== items) {
    setState({ items, choices: getRecommended(items) });
  }

  const { choices } = state;
  const setChoices = (next) => setState({ items, choices: next });
  const left = items.filter(({ id }) => !choices[id]).length;
  const { name, title, submit, description } = SOURCES[source];
  // 자동으로 정하지 못한 항목만 물을 때는 추천이 없다
  const noRecommendation = items.some(({ reason }) => reason);

  // 합치기가 없는 기능은 원격(파일) 쪽을 고른다
  const chooseAll = (side) =>
    setChoices(
      Object.fromEntries(
        items.map(({ id, options }) => [id, options[side] ? side : 'remote']),
      ),
    );

  return (
    <>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <DialogContentText variant="body2">
          {description} 기능마다 사용할 설정을 골라 주세요. 적용한 뒤에는 되돌릴
          수 없습니다.
        </DialogContentText>
        <Stack
          direction="row"
          sx={{
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
            py: 1.5,
          }}
        >
          <Typography variant="body2">한꺼번에 선택</Typography>
          <ButtonGroup size="small" aria-label="한꺼번에 선택">
            {source === 'drive' && !noRecommendation && (
              <Button onClick={() => setChoices(getRecommended(items))}>
                추천
              </Button>
            )}
            {source !== 'drive' && (
              <Button onClick={() => chooseAll('merge')}>합치기</Button>
            )}
            <Button onClick={() => chooseAll('local')}>현재 설정</Button>
            <Button
              sx={{ textTransform: 'none' }}
              onClick={() => chooseAll('remote')}
            >
              {name}
            </Button>
          </ButtonGroup>
        </Stack>
        {items.map((item) => (
          <MergeItem
            key={item.id}
            item={item}
            source={source}
            value={choices[item.id]}
            onChange={(id, side) => setChoices({ ...choices, [id]: side })}
          />
        ))}
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel}>취소</Button>
        <Button
          variant="contained"
          disabled={left > 0}
          onClick={() => onSubmit(choices)}
        >
          {left > 0 ? `${left}개를 더 골라 주세요` : submit}
        </Button>
      </DialogActions>
    </>
  );
}

MergeDialogBody.propTypes = {
  items: PropTypes.arrayOf(itemShape).isRequired,
  source: sourceType,
  onSubmit: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
};

// items가 null이면 닫는다.
function MergeDialog({ items, source, onSubmit, onCancel }) {
  return (
    <Dialog open={!!items} fullWidth maxWidth="sm" onClose={onCancel}>
      {items && (
        <MergeDialogBody
          items={items}
          source={source}
          onSubmit={onSubmit}
          onCancel={onCancel}
        />
      )}
    </Dialog>
  );
}

MergeDialog.propTypes = {
  items: PropTypes.arrayOf(itemShape),
  source: sourceType,
  onSubmit: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
};

export default MergeDialog;

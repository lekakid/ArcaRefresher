import { useDeferredValue, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { Box, Button, ButtonBase, TextField, Typography } from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

import { CopyValueButton } from './CopyButton';
import LongText from './LongText';

// 객체와 배열의 항목을 한 번에 보이는 개수
const PAGE_SIZE = 100;
// 이보다 깊은 항목은 그리지 않는다. 렌더링 중 호출 스택이 넘치지 않게 한다.
const MAX_DEPTH = 30;

const isContainer = (value) => value !== null && typeof value === 'object';

// ComfyUI의 노드 연결: [노드 id, 출력 번호]
const isLink = (value, classTypes) =>
  Array.isArray(value) &&
  value.length === 2 &&
  typeof value[0] === 'string' &&
  Number.isInteger(value[1]) &&
  classTypes.has(value[0]);

// 노드의 검색 대상을 소문자로 모은다. owner는 그 글자가 속한 객체나 배열이다.
function indexNode(node, classTypes) {
  const terms = [];
  const stack = [{ value: node.inputs, parent: null }];
  while (stack.length) {
    const owner = stack.pop();
    Object.entries(owner.value).forEach(([name, value]) => {
      // 배열의 순번은 검색하지 않는다.
      if (!Array.isArray(owner.value)) {
        terms.push({ text: name.toLowerCase(), owner });
      }
      // 연결은 화면에 노드 id와 출력 번호 배열로 보이지 않으므로 뺀다.
      if (isLink(value, classTypes)) return;
      if (isContainer(value)) stack.push({ value, parent: owner });
      else terms.push({ text: String(value).toLowerCase(), owner });
    });
  }

  return {
    node,
    head: [node.id, node.classType, node.title].join('\n').toLowerCase(),
    terms,
  };
}

// 검색 결과와, 일치하는 값이 있어 자동으로 펼칠 대상을 구한다.
function search(index, query) {
  const autoOpen = new Set();
  if (!query) return { nodes: index.map(({ node }) => node), autoOpen };

  const nodes = [];
  index.forEach(({ node, head, terms }) => {
    let inputMatched = false;
    terms.forEach(({ text, owner }) => {
      if (!text.includes(query)) return;
      inputMatched = true;
      for (let o = owner; o && !autoOpen.has(o.value); o = o.parent) {
        autoOpen.add(o.value);
      }
    });
    const headMatched = head.includes(query);
    if (!headMatched && !inputMatched) return;
    nodes.push(node);
    if (!headMatched) autoOpen.add(node);
  });

  return { nodes, autoOpen };
}

function Disclosure({ open, onToggle, children }) {
  const Icon = open ? ExpandMoreIcon : ChevronRightIcon;

  return (
    <ButtonBase
      aria-expanded={open}
      onClick={onToggle}
      sx={{
        display: 'flex',
        justifyContent: 'flex-start',
        gap: 0.5,
        width: '100%',
        py: 0.5,
        borderRadius: 1,
        textAlign: 'left',
        '&:hover': { backgroundColor: 'action.hover' },
        '&.Mui-focusVisible': {
          outline: '2px solid',
          outlineColor: 'primary.main',
          outlineOffset: -2,
        },
      }}
    >
      <Icon fontSize="small" sx={{ flexShrink: 0, color: 'text.secondary' }} />
      <Typography
        component="span"
        variant="body2"
        sx={{ minWidth: 0, overflowWrap: 'anywhere' }}
      >
        {children}
      </Typography>
    </ButtonBase>
  );
}

Disclosure.propTypes = {
  open: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
  children: PropTypes.node.isRequired,
};

const childrenSx = {
  ml: 1,
  pl: 1,
  borderLeft: '1px solid',
  borderColor: 'divider',
};

function Value({ name, value, classTypes }) {
  const link = isLink(value, classTypes);
  const isString = typeof value === 'string';
  const text = link ? '' : String(value);

  let shown = text;
  if (link) shown = `→ ${value[0]} · ${classTypes.get(value[0])}`;
  else if (value === '') shown = '(빈 문자열)';

  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, py: 0.25 }}>
      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ maxWidth: '40%', overflowWrap: 'anywhere' }}
      >
        {name}
      </Typography>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <LongText
          text={shown}
          sx={{
            // 숫자, true, null 등은 문자열과 구분한다.
            ...(!link && !isString && { fontFamily: 'monospace' }),
            ...((value === '' || value === null) && {
              color: 'text.secondary',
              fontStyle: 'italic',
            }),
          }}
        />
      </Box>
      {!link && value !== '' && value !== null && (
        <CopyValueButton name={name} text={text} />
      )}
    </Box>
  );
}

Value.propTypes = {
  name: PropTypes.string.isRequired,
  // null을 포함한 JSON 값과 BigInt
  value: PropTypes.any,
  classTypes: PropTypes.instanceOf(Map).isRequired,
};

// 객체나 배열의 항목 목록
function Entries({ value, name, depth, tree }) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const { classTypes, isOpen, toggle } = tree;
  const entries = Object.entries(value);

  return (
    <>
      {entries.slice(0, limit).map(([key, child]) => {
        const childName = Array.isArray(value) ? `${name}[${key}]` : key;
        if (!isContainer(child) || isLink(child, classTypes)) {
          return (
            <Value
              key={key}
              name={childName}
              value={child}
              classTypes={classTypes}
            />
          );
        }

        const open = isOpen(child);
        const size = Object.keys(child).length;

        return (
          <Box key={key}>
            <Disclosure open={open} onToggle={() => toggle(child)}>
              {childName} {Array.isArray(child) ? `[${size}]` : `{${size}}`}
            </Disclosure>
            {open && (
              <Box sx={childrenSx}>
                {depth < MAX_DEPTH ? (
                  <Entries
                    value={child}
                    name={childName}
                    depth={depth + 1}
                    tree={tree}
                  />
                ) : (
                  <Typography variant="caption" color="text.secondary">
                    더 깊은 항목은 표시하지 않습니다. 전체 원문을 복사해
                    확인하세요.
                  </Typography>
                )}
              </Box>
            )}
          </Box>
        );
      })}
      {entries.length > limit && (
        <Button size="small" onClick={() => setLimit(limit + PAGE_SIZE)}>
          더 보기 ({limit}/{entries.length})
        </Button>
      )}
    </>
  );
}

Entries.propTypes = {
  value: PropTypes.oneOfType([PropTypes.object, PropTypes.array]).isRequired,
  name: PropTypes.string.isRequired,
  depth: PropTypes.number.isRequired,
  tree: PropTypes.shape({
    classTypes: PropTypes.instanceOf(Map).isRequired,
    isOpen: PropTypes.func.isRequired,
    toggle: PropTypes.func.isRequired,
  }).isRequired,
};

function NodeViewer({ nodes }) {
  const [input, setInput] = useState('');
  const query = useDeferredValue(input).trim().toLowerCase();
  // 검색하지 않을 때 사용자가 펼친 노드와 하위 항목
  const [opened, setOpened] = useState(() => new Set());
  // 검색 중에 직접 펼치거나 접은 상태. 검색어가 바뀌면 버린다.
  const [searching, setSearching] = useState({ query: '', states: new Map() });
  if (searching.query !== query) {
    setSearching({ query, states: new Map() });
  }

  const classTypes = useMemo(
    () => new Map(nodes.map(({ id, classType }) => [id, classType])),
    [nodes],
  );
  const index = useMemo(
    () => nodes.map((node) => indexNode(node, classTypes)),
    [nodes, classTypes],
  );
  const result = useMemo(() => search(index, query), [index, query]);

  // 입력할 때마다 목록을 다시 그리지 않게 한다.
  const list = useMemo(() => {
    const isOpen = (target) =>
      (query ? searching.states.get(target) : undefined) ??
      (opened.has(target) || result.autoOpen.has(target));
    const toggle = (target) => {
      const next = !isOpen(target);
      if (query) {
        setSearching({
          query,
          states: new Map(searching.states).set(target, next),
        });
        return;
      }
      const set = new Set(opened);
      if (next) set.add(target);
      else set.delete(target);
      setOpened(set);
    };
    const tree = { classTypes, isOpen, toggle };

    return result.nodes.map((node) => {
      const { id, classType, title, inputs } = node;
      const open = isOpen(node);

      return (
        <Box key={id}>
          <Disclosure open={open} onToggle={() => toggle(node)}>
            {id} · {classType}
            {title && title !== classType && ` (${title})`}
          </Disclosure>
          {open && (
            <Box sx={childrenSx}>
              {Object.keys(inputs).length ? (
                <Entries value={inputs} name="" depth={1} tree={tree} />
              ) : (
                <Typography variant="body2" color="text.secondary">
                  입력이 없습니다.
                </Typography>
              )}
            </Box>
          )}
        </Box>
      );
    });
  }, [classTypes, opened, query, result, searching]);

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        minHeight: 0,
      }}
    >
      <TextField
        fullWidth
        size="small"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="노드 이름이나 값 검색"
        slotProps={{ htmlInput: { 'aria-label': '노드 검색' } }}
      />
      {query && (
        <Typography variant="caption" color="text.secondary" role="status">
          {result.nodes.length}/{nodes.length}개
        </Typography>
      )}
      <Box
        // 검색창은 두고 목록만 스크롤한다.
        sx={{ flex: 1, minHeight: 0, mt: 0.5, overflowY: 'auto' }}
      >
        {list}
        {query && result.nodes.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            일치하는 노드가 없습니다.
          </Typography>
        )}
      </Box>
    </Box>
  );
}

NodeViewer.propTypes = {
  nodes: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      classType: PropTypes.string.isRequired,
      title: PropTypes.string.isRequired,
      inputs: PropTypes.object.isRequired,
    }),
  ).isRequired,
};

export default NodeViewer;

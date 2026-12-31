// Base64 코드를 복호화 결과 노드로 바꾸는 DOM 처리

import { findCodes } from './decodeText';

const BLOCK_TAGS = new Set(
  (
    'address article aside blockquote caption center dd details dialog div dl ' +
    'dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hr ' +
    'li main nav ol p pre section summary table tbody td tfoot th thead tr ul'
  ).split(' '),
);
// 내용을 읽지 않고, 앞뒤를 이을 수도 없는 요소
const OPAQUE_TAGS = new Set(
  (
    'img picture video audio iframe embed object svg math canvas input ' +
    'button textarea select script style noscript template'
  ).split(' '),
);
const OPAQUE_SELECTOR = [...OPAQUE_TAGS].join(',');

function isCodeLink(anchor) {
  return (
    !anchor.querySelector(OPAQUE_SELECTOR) &&
    /^[A-Za-z0-9+/]*={0,2}$/.test(anchor.textContent.replace(/\s/g, ''))
  );
}

// 텍스트를 이어 붙이고, 각 구간이 어느 노드에서 왔는지 기록한다.
function collectText(root) {
  let text = '';
  const parts = [];

  const visit = (node, anchor) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const start = text.length;
      text += node.data;
      parts.push({ node, anchor, start, end: text.length });
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const tag = node.localName;
    if (tag === 'br') {
      parts.push({
        node,
        anchor,
        start: text.length,
        end: text.length + 1,
      });
      text += '\n';
      return;
    }
    if (OPAQUE_TAGS.has(tag) || (tag === 'a' && !isCodeLink(node))) {
      text += '\uFFFC';
      return;
    }

    const block = BLOCK_TAGS.has(tag);
    const nextAnchor = tag === 'a' ? node : anchor;
    if (block) text += '\n';
    node.childNodes.forEach((child) => visit(child, nextAnchor));
    if (block) text += '\n';
  };

  root.childNodes.forEach((child) => visit(child));

  return { text, parts };
}

function createNode(segment) {
  switch (segment.type) {
    case 'link': {
      const link = document.createElement('a');
      link.className = 'base64';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.href = segment.href;
      link.textContent = segment.text;
      return link;
    }
    case 'break':
      return document.createElement('br');
    case 'invalid': {
      const wrapper = document.createElement('span');
      wrapper.className = 'base64';
      const warning = document.createElement('span');
      warning.style.color = 'red';
      warning.style.fontWeight = '700';
      warning.textContent = '(⚠️ URL 형식에 맞지 않음)';
      wrapper.append(`${segment.text} `, warning);
      return wrapper;
    }
    default:
      return document.createTextNode(segment.text);
  }
}

// 코드가 <a>의 공백을 뺀 글자 전체를 덮는지 확인한다.
function coversAnchor(code, anchor, parts) {
  return parts
    .filter((part) => part.anchor === anchor && part.node.localName !== 'br')
    .every((part) => {
      const { data } = part.node;
      const first = data.search(/\S/);
      if (first < 0) return true;
      return (
        code.start <= part.start + first &&
        code.end >= part.start + data.trimEnd().length
      );
    });
}

// 노드별로 바꿀 내용을 모은다.
function planEdits(codes, parts) {
  const edits = new Map();

  codes.forEach((code) => {
    const overlapped = parts.filter(
      (part) => part.start < code.end && part.end > code.start,
    );
    const anchors = new Set(overlapped.map((p) => p.anchor).filter(Boolean));
    if (![...anchors].every((a) => coversAnchor(code, a, parts))) return;

    let nodes = code.segments.map(createNode);
    overlapped.forEach((part) => {
      const target = part.anchor || part.node;
      if (target !== part.node || target.nodeType !== Node.TEXT_NODE) {
        // <a>와 <br>은 통째로 바꾼다.
        if (!edits.has(target)) edits.set(target, { nodes });
      } else {
        if (!edits.has(target)) edits.set(target, { ranges: [] });
        edits.get(target).ranges.push({
          from: Math.max(code.start - part.start, 0),
          to: Math.min(code.end - part.start, part.end - part.start),
          nodes,
        });
      }
      nodes = [];
    });
  });

  return edits;
}

function buildReplacement(target, { nodes, ranges }) {
  if (!ranges) return nodes;

  const result = [];
  let offset = 0;
  const pushText = (to) => {
    if (to > offset) {
      result.push(document.createTextNode(target.data.slice(offset, to)));
    }
  };
  ranges.forEach((range) => {
    pushText(range.from);
    result.push(...range.nodes);
    offset = range.to;
  });
  pushText(target.data.length);

  return result;
}

// root 아래의 코드를 복호화 결과로 바꾸고 되돌리는 함수를 돌려준다.
// 원래 노드는 수정하지 않고 보관했다가 그대로 되돌린다.
export function replaceCodes(root, max) {
  const { text, parts } = collectText(root);
  const codes = findCodes(text, max);
  if (codes.length === 0) return undefined;

  const history = [];
  planEdits(codes, parts).forEach((edit, original) => {
    const inserted = buildReplacement(original, edit);
    // 되돌릴 자리를 표시한다.
    if (inserted.length === 0) inserted.push(document.createTextNode(''));
    original.replaceWith(...inserted);
    history.push({ original, inserted });
  });
  if (history.length === 0) return undefined;

  return () => {
    history.forEach(({ original, inserted }) => {
      const marker = inserted.find((node) => node.parentNode);
      if (!marker) return;

      marker.before(original);
      inserted.forEach((node) => node.remove());
    });
  };
}

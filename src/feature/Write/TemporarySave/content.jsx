/** 임시 저장한 글의 본문을 글자, 미디어, 삽입 콘텐츠 블록으로 나눈다. */
import { getDocument, releaseDocument } from 'func/dom';

const BLOCK_TAGS = new Set(
  [
    'address article aside blockquote caption dd details div dl dt figcaption',
    'figure footer h1 h2 h3 h4 h5 h6 header hr li main nav ol p pre section',
    'summary table tbody tfoot thead tr ul',
  ]
    .join(' ')
    .split(' '),
);
const EMBED_TAGS = new Set(['iframe', 'embed', 'object', 'audio']);
const SKIP_TAGS = new Set(['script', 'style', 'template', 'noscript']);

// 글 객체 -> 분석 결과. 바뀌지 않은 글은 다시 처리하지 않는다.
const cache = new WeakMap();

export function parseContent(html) {
  const blocks = [];
  let buffer = '';

  const breakLine = () => {
    if (buffer && !buffer.endsWith('\n')) buffer += '\n';
  };
  const flush = () => {
    const text = buffer
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    if (text) blocks.push({ type: 'text', text });
    buffer = '';
  };
  const append = (value, pre) => {
    let text = pre ? value : value.replace(/\s+/g, ' ');
    if (!pre && (!buffer || /\s$/.test(buffer))) text = text.trimStart();
    buffer += text;
  };

  const walk = (node, pre) => {
    if (node.nodeType === Node.TEXT_NODE) {
      append(node.nodeValue, pre);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const tag = node.localName;
    if (SKIP_TAGS.has(tag)) return;
    if (tag === 'br') {
      buffer += '\n';
      return;
    }
    if (tag === 'img' && node.classList.contains('twemoji')) {
      append(node.getAttribute('alt') ?? '', pre);
      return;
    }
    if (tag === 'img' || tag === 'video') {
      const url =
        node.getAttribute('src') ??
        node.querySelector('source[src]')?.getAttribute('src');
      if (!url) return;
      flush();
      blocks.push({
        type: 'media',
        tag,
        url,
        poster: node.getAttribute('poster'),
      });
      return;
    }
    if (EMBED_TAGS.has(tag)) {
      flush();
      blocks.push({ type: 'embed' });
      return;
    }

    const isBlock = BLOCK_TAGS.has(tag);
    if (isBlock) breakLine();
    // 표의 칸끼리 글자가 붙지 않게 한다.
    if ((tag === 'td' || tag === 'th') && buffer && !/\s$/.test(buffer)) {
      buffer += ' ';
    }
    node.childNodes.forEach((child) => walk(child, pre || tag === 'pre'));
    if (isBlock) breakLine();
  };

  const page = getDocument(html);
  page.body.childNodes.forEach((child) => walk(child, false));
  flush();
  releaseDocument(page);

  const text = blocks
    .filter(({ type }) => type === 'text')
    .map((block) => block.text)
    .join(' ')
    .replace(/\s+/g, ' ');

  return {
    blocks,
    media: blocks.filter(({ type }) => type === 'media'),
    text,
  };
}

export function getArticleContent(article) {
  let result = cache.get(article);
  if (!result) {
    result = parseContent(article.content ?? '');
    cache.set(article, result);
  }
  return result;
}

// DOM을 다루지 않는 Base64 코드 탐색과 복호화 결과 해석

import { decode, decodeStrict } from './base64';

export const URL_REGEX =
  /^(https?:\/\/(www\.)?)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_+.~#?&//=]*)$/;

export function toHref(url) {
  return url.replace(/^(?:(https?):)?\/*/i, (_, s) => `${s || 'https'}://`);
}

// 한 코드로 이어 볼 수 있는 최대 조각 수
const MAX_PIECES = 100;
// 중첩 인코딩을 풀어 보는 최대 깊이
const MAX_DEPTH = 5;

const CODE_START = /aHR0|YUhS/g;
const CANDIDATE =
  /(aHR0|YUhS)([A-Za-z0-9+/]{4})*([A-Za-z0-9+/]{3}=?|[A-Za-z0-9+/]{2}(==)?)?/;
const PIECE = /([A-Za-z0-9+/]+)(={0,2})/y;
const LINE_GAP = /\s*\n\s*(?=[A-Za-z0-9+/])/y;
// 탭, 줄바꿈 외의 제어 문자
const CONTROL_CHAR = /[^\P{Cc}\t\r\n]/u;

function addPadding(code) {
  return code.padEnd(Math.ceil(code.length / 4) * 4, '=');
}

function matchAt(regex, text, index) {
  regex.lastIndex = index;
  return regex.exec(text);
}

// 복호화할 수 없거나 글자가 아닌 결과면 undefined
function tryDecodeStrict(code) {
  try {
    const decoded = decodeStrict(addPadding(code));
    return CONTROL_CHAR.test(decoded) ? undefined : decoded;
  } catch {
    return undefined;
  }
}

// 코드 뒤에 줄바꿈으로 이어질 수 있는 조각을 모은다.
function collectPieces(text, start) {
  const pieces = [];
  let joined = '';
  let index = start;

  while (pieces.length < MAX_PIECES) {
    const [, body, padding] = matchAt(PIECE, text, index);
    if (pieces.length > 0 && /^(aHR0|YUhS)/.test(body)) {
      // 앞 코드가 공백으로 끝나지 않으면 별개의 새 코드다.
      if (joined.length % 4 !== 0) break;
      let decoded;
      try {
        decoded = decode(joined);
      } catch {
        break;
      }
      if (!/\s$/.test(decoded)) break;
    }

    pieces.push({ start: index, body, padding });
    joined += body;
    if (padding) break;

    const gap = matchAt(LINE_GAP, text, index + body.length);
    if (!gap) break;
    index = LINE_GAP.lastIndex;
  }

  return pieces;
}

// 앞에서부터 count개의 조각을 이은 코드와 원문에서의 끝 위치
function buildRange(pieces, count) {
  const used = pieces.slice(0, count);
  const last = used[used.length - 1];
  let code = used.map((p) => p.body).join('');
  let end = last.start + last.body.length;

  if (code.length % 4 === 1) {
    // 남는 한 글자는 코드에서 뺀다. 그 조각이 한 글자뿐이면 더 짧은 범위와 같다.
    if (last.body.length === 1) return undefined;
    code = code.slice(0, -1);
    end -= 1;
  } else {
    end += Math.min(last.padding.length, (4 - (code.length % 4)) % 4);
  }

  return { code, end };
}

function appendText(segments, text) {
  if (!text) return;
  const last = segments[segments.length - 1];
  if (last?.type === 'text') {
    last.text += text;
    return;
  }
  segments.push({ type: 'text', text });
}

function createLink(text) {
  return { type: 'link', text, href: toHref(text) };
}

// 스킴 없는 주소는 최상위 도메인이 영문 2자 이상일 때만 인정한다.
function isBareUrl(text) {
  if (!URL_REGEX.test(text)) return false;
  const host = text.split(/[/?#]/)[0].replace(/:\d*$/, '');
  return /\.[a-zA-Z]{2,}$/.test(host);
}

// URL이 아닌 토큰 안의 코드를 다시 복호화한다.
function parseToken(segments, token, depth) {
  const match = depth < MAX_DEPTH && CANDIDATE.exec(token);
  const decoded = match ? tryDecodeStrict(match[0]) : undefined;
  if (decoded === undefined) {
    appendText(segments, token);
    return;
  }

  appendText(segments, token.slice(0, match.index));
  parseDecoded(decoded, depth + 1).forEach((segment) => {
    if (segment.type === 'text') appendText(segments, segment.text);
    else segments.push(segment);
  });
  parseToken(segments, token.slice(match.index + match[0].length), depth);
}

function parseDecoded(decoded, depth = 0) {
  const segments = [];

  decoded
    .trim()
    .split(/\r\n|\r|\n/)
    .forEach((line, lineIndex) => {
      if (lineIndex > 0) segments.push({ type: 'break' });

      if (!/^\s*https?:\/\//i.test(line) && isBareUrl(line.trim())) {
        segments.push(createLink(line.trim()));
        return;
      }

      // 짝수 번째는 토큰, 홀수 번째는 공백
      const parts = line.split(/(\s+)/);
      let previousLink = false;
      for (let i = 0; i < parts.length; i += 2) {
        const token = parts[i];
        const isUrl = /^https?:\/\//i.test(token);
        const isLink = isUrl && URL_REGEX.test(token);

        if (i > 0) {
          if (previousLink && isLink) segments.push({ type: 'break' });
          else appendText(segments, parts[i - 1]);
        }
        previousLink = isLink;

        if (isLink) segments.push(createLink(token));
        else if (isUrl || isBareUrl(token)) appendText(segments, token);
        else parseToken(segments, token, depth);
      }
    });

  return segments;
}

// start에서 시작하는 코드를 해석한다.
function readCode(text, start) {
  const pieces = collectPieces(text, start);

  for (let count = pieces.length; count > 0; count -= 1) {
    const range = buildRange(pieces, count);
    if (range) {
      const decoded = tryDecodeStrict(range.code);
      if (decoded !== undefined) {
        const segments = parseDecoded(decoded);
        if (segments.some((s) => s.type === 'link')) {
          return { start, end: range.end, segments };
        }
      }
    }
  }

  // 링크가 나오는 범위가 없으면 첫 조각만 복호화한다.
  const { code, end } = buildRange(pieces, 1);
  try {
    const raw = decode(addPadding(code));
    const strict = tryDecodeStrict(code);
    const parsed = strict === undefined ? undefined : parseDecoded(strict);
    const invalidText = parsed
      ? parsed.map((s) => (s.type === 'break' ? '\n' : s.text)).join('')
      : raw.trim();

    return {
      start,
      end,
      segments: [{ type: 'invalid', text: invalidText }],
    };
  } catch (error) {
    console.warn(`[findCodes] 복호화 오류\n원문: ${code}`, error);
    return undefined;
  }
}

// text에서 Base64 코드를 최대 max개 찾는다.
// '\n'은 줄/문단 경계, '\uFFFC'는 이을 수 없는 경계다.
export function findCodes(text, max) {
  const codes = [];
  const startRegex = new RegExp(CODE_START);

  while (codes.length < max) {
    const match = startRegex.exec(text);
    if (!match) break;

    const code = readCode(text, match.index);
    if (code) {
      codes.push(code);
      startRegex.lastIndex = code.end;
    }
  }

  return codes;
}

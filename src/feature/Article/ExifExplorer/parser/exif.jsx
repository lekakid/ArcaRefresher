// TIFF 바이트에서 표시에 필요한 태그만 읽는다. GPS는 있는지만 확인하고 값은 읽지 않는다.
import { decodeText } from './container';

// IFD 하나에서 읽는 항목 수의 상한
const MAX_ENTRIES = 512;

const TYPE_SIZE = {
  1: 1,
  2: 1,
  3: 2,
  4: 4,
  5: 8,
  7: 1,
  9: 4,
  10: 8,
  13: 4,
};

const EXIF_IFD = 0x8769;
const GPS_IFD = 0x8825;
const USER_COMMENT = 0x9286;

const STRING_TAGS = {
  0x010e: 'description',
  0x010f: 'make',
  0x0110: 'model',
  0x0131: 'software',
  0x0132: 'dateTime',
  0x013b: 'artist',
  0x8298: 'copyright',
  0x9003: 'dateTimeOriginal',
  0xa434: 'lensModel',
};

const NUMBER_TAGS = {
  0x829a: 'exposureTime',
  0x829d: 'fNumber',
  0x8827: 'iso',
  0x920a: 'focalLength',
};

// 끝의 NUL을 제거한다.
function trimNull(text) {
  let end = text.length;
  while (end > 0 && text.charCodeAt(end - 1) === 0) end -= 1;
  return text.slice(0, end);
}

// BOM과 NUL의 위치로 UTF-16의 바이트 순서를 정한다. 알 수 없으면 TIFF를 따른다.
function decodeUtf16(bytes, littleEndian) {
  let little = littleEndian;
  if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    little = true;
  } else if (bytes[0] === 0xfe && bytes[1] === 0xff) {
    little = false;
  } else {
    let high = 0;
    let low = 0;
    for (let i = 0; i + 1 < bytes.length; i += 2) {
      if (bytes[i] === 0) high += 1;
      if (bytes[i + 1] === 0) low += 1;
    }
    // 영문자의 NUL이 짝수 위치에 많으면 BE, 홀수 위치에 많으면 LE다.
    if (high !== low) little = low > high;
  }

  const even = bytes.subarray(0, bytes.length - (bytes.length % 2));
  return new TextDecoder(little ? 'utf-16le' : 'utf-16be').decode(even);
}

function decodeUserComment(bytes, littleEndian) {
  const prefix = String.fromCharCode(...bytes.subarray(0, 8));
  const body = bytes.subarray(8);

  if (prefix === 'UNICODE\0') {
    return trimNull(decodeUtf16(body, littleEndian));
  }
  if (prefix === 'ASCII\0\0\0') return trimNull(decodeText(body));

  // 접두가 없거나 비어 있으면 UTF-8인 경우만 읽는다.
  const known = prefix === '\0\0\0\0\0\0\0\0' || prefix === 'JIS\0\0\0\0\0';
  try {
    return trimNull(
      new TextDecoder('utf-8', { fatal: true }).decode(known ? body : bytes),
    );
  } catch {
    return '';
  }
}

/**
 * @param {Uint8Array|null} bytes TIFF 헤더부터 시작하는 데이터
 * @returns {{tags: object, userComments: string[], hasGps: boolean}}
 */
export default function readExif(bytes) {
  const result = { tags: {}, userComments: [], hasGps: false };
  if (!bytes || bytes.length < 8) return result;

  const order = String.fromCharCode(bytes[0], bytes[1]);
  if (order !== 'II' && order !== 'MM') return result;
  const little = order === 'II';
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (data.getUint16(2, little) !== 42) return result;

  // 첫 번째 값만 읽는다.
  const readNumber = (type, offset, length) => {
    if (length < TYPE_SIZE[type]) return null;
    if (type === 3) return data.getUint16(offset, little);
    if (type === 4 || type === 13) return data.getUint32(offset, little);
    if (type === 9) return data.getInt32(offset, little);
    if (type === 5 || type === 10) {
      const get = type === 5 ? 'getUint32' : 'getInt32';
      const numerator = data[get](offset, little);
      const denominator = data[get](offset + 4, little);
      return denominator ? numerator / denominator : null;
    }
    return null;
  };

  // 같은 IFD를 다시 읽지 않아 순환 참조를 막는다. IFD는 IFD0과 ExifIFD만 읽는다.
  const visited = new Set();
  const queue = [data.getUint32(4, little)];

  while (queue.length && visited.size < 4) {
    const ifd = queue.shift();
    if (ifd < 8 || ifd + 2 > bytes.length || visited.has(ifd)) continue;
    visited.add(ifd);

    const count = Math.min(data.getUint16(ifd, little), MAX_ENTRIES);
    for (let i = 0; i < count; i += 1) {
      const entry = ifd + 2 + i * 12;
      if (entry + 12 > bytes.length) break;

      const tag = data.getUint16(entry, little);
      if (tag === GPS_IFD) {
        result.hasGps = true;
        continue;
      }

      const type = data.getUint16(entry + 2, little);
      const size = TYPE_SIZE[type];
      if (!size) continue;
      const length = size * data.getUint32(entry + 4, little);
      const offset =
        length <= 4 ? entry + 8 : data.getUint32(entry + 8, little);
      if (offset >= bytes.length) continue;
      // 잘린 값은 남은 만큼만 읽는다.
      const value = bytes.subarray(offset, offset + length);

      if (tag === EXIF_IFD) {
        const next = readNumber(type, offset, value.length);
        if (next) queue.push(next);
      } else if (tag === USER_COMMENT) {
        const comment = decodeUserComment(value, little);
        if (comment.trim()) result.userComments.push(comment);
      } else if (STRING_TAGS[tag] && (type === 2 || type === 7)) {
        const end = value.indexOf(0);
        const text = decodeText(
          end < 0 ? value : value.subarray(0, end),
          value.length < length,
        ).trim();
        if (text) result.tags[STRING_TAGS[tag]] = text;
      } else if (NUMBER_TAGS[tag]) {
        const number = readNumber(type, offset, value.length);
        if (number > 0) result.tags[NUMBER_TAGS[tag]] = number;
      }
    }
  }

  return result;
}

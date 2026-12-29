// 파일 앞 바이트로 형식을 판별해 EXIF(TIFF)와 텍스트 항목을 꺼낸다.

// 항목 수와 압축 해제 크기의 상한
const MAX_TEXTS = 64;
export const MAX_INFLATED = 32 * 1024 * 1024;

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const XMP_HEADER = 'http://ns.adobe.com/xap/1.0/\0';

function matches(bytes, offset, expected) {
  if (offset + expected.length > bytes.length) return false;
  for (let i = 0; i < expected.length; i += 1) {
    const code =
      typeof expected === 'string' ? expected.charCodeAt(i) : expected[i];
    if (bytes[offset + i] !== code) return false;
  }
  return true;
}

const fourCC = (bytes, offset) =>
  String.fromCharCode(...bytes.subarray(offset, offset + 4));

const view = (bytes) =>
  new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

/**
 * UTF-8로 유효하면 UTF-8, 아니면 latin1로 읽는다.
 * @param {Uint8Array} bytes
 * @param {boolean} [truncated] 잘린 데이터면 끝의 미완성 문자를 버린다.
 */
export function decodeText(bytes, truncated = false) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes, {
      stream: truncated,
    });
  } catch {
    return new TextDecoder('latin1').decode(bytes);
  }
}

// EXIF 데이터 앞의 'Exif\0\0'를 떼고 TIFF 헤더부터 돌려준다.
function stripExifHeader(bytes) {
  return matches(bytes, 0, 'Exif\0\0') ? bytes.subarray(6) : bytes;
}

function addText(result, key, text) {
  if (text && result.texts.length < MAX_TEXTS) {
    result.texts.push({ key, text });
  }
}

function readWebp(bytes, result) {
  const data = view(bytes);
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const type = fourCC(bytes, offset);
    const size = data.getUint32(offset + 4, true);
    const body = bytes.subarray(offset + 8, offset + 8 + size);

    if (type === 'ALPH') {
      result.hasAlpha = true;
    } else if (type === 'VP8X') {
      if (body[0] & 0x10) result.hasAlpha = true;
    } else if (type === 'VP8L') {
      // 서명 1바이트 뒤의 너비 14비트, 높이 14비트 다음이 alpha_is_used
      if (body[4] & 0x10) result.hasAlpha = true;
    } else if (type === 'EXIF') {
      result.exif = stripExifHeader(body);
    } else if (type === 'XMP ') {
      addText(result, 'XMP', decodeText(body, body.length < size));
    }

    // 청크는 짝수 위치에 맞춰져 있다.
    offset += 8 + size + (size % 2);
  }
}

export async function inflate(bytes, format = 'deflate') {
  const reader = new Blob([bytes])
    .stream()
    .pipeThrough(new DecompressionStream(format))
    .getReader();
  const parts = [];
  let length = 0;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > MAX_INFLATED) {
      await reader.cancel();
      throw new Error('압축을 푼 크기가 너무 큼');
    }
    parts.push(value);
  }

  return new Uint8Array(await new Blob(parts).arrayBuffer());
}

// tEXt, zTXt, iTXt 청크 하나를 { key, text }로 읽는다.
async function readPngText(type, body, truncated) {
  const keyEnd = body.indexOf(0);
  if (keyEnd < 0) return null;
  const keyword = decodeText(body.subarray(0, keyEnd));
  const key = keyword === 'XML:com.adobe.xmp' ? 'XMP' : keyword;

  if (type === 'tEXt') {
    return { key, text: decodeText(body.subarray(keyEnd + 1), truncated) };
  }

  let compressed = true;
  let method;
  let start;
  if (type === 'zTXt') {
    method = body[keyEnd + 1];
    start = keyEnd + 2;
  } else {
    compressed = body[keyEnd + 1] === 1;
    method = body[keyEnd + 2];
    const languageEnd = body.indexOf(0, keyEnd + 3);
    if (languageEnd < 0) return null;
    const translatedEnd = body.indexOf(0, languageEnd + 1);
    if (translatedEnd < 0) return null;
    start = translatedEnd + 1;
  }

  let value = body.subarray(start);
  if (compressed) {
    if (method !== 0) return null;
    value = await inflate(value);
  }
  return { key, text: decodeText(value, truncated) };
}

async function readPng(bytes, result) {
  const data = view(bytes);
  let offset = PNG_SIGNATURE.length;
  while (offset + 8 <= bytes.length) {
    const size = data.getUint32(offset);
    const type = fourCC(bytes, offset + 4);
    if (type === 'IEND') break;
    const body = bytes.subarray(offset + 8, offset + 8 + size);

    if (type === 'IHDR') {
      // 색상 형식 4(회색+알파), 6(RGBA)
      result.hasAlpha = body[9] === 4 || body[9] === 6;
    } else if (type === 'eXIf') {
      result.exif = stripExifHeader(body);
    } else if (type === 'tEXt' || type === 'zTXt' || type === 'iTXt') {
      try {
        const entry = await readPngText(type, body, body.length < size);
        if (entry) addText(result, entry.key, entry.text);
      } catch (error) {
        console.warn('[ExifExplorer] 텍스트 청크를 읽지 못함', error);
      }
    }

    // 길이, 종류, 본문, CRC
    offset += 12 + size;
  }
}

function readJpeg(bytes, result) {
  const data = view(bytes);
  let offset = 2;
  while (offset + 2 <= bytes.length) {
    if (bytes[offset] !== 0xff) break;
    const marker = bytes[offset + 1];
    // 채움 바이트
    if (marker === 0xff) {
      offset += 1;
      continue;
    }
    // SOS, EOI
    if (marker === 0xda || marker === 0xd9) break;
    // 길이가 없는 마커
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    if (offset + 4 > bytes.length) break;
    const size = data.getUint16(offset + 2);
    if (size < 2) break;
    const body = bytes.subarray(offset + 4, offset + 2 + size);
    const truncated = body.length < size - 2;

    if (marker === 0xe1) {
      if (matches(body, 0, 'Exif\0\0')) {
        result.exif = body.subarray(6);
      } else if (matches(body, 0, XMP_HEADER)) {
        const xmp = body.subarray(XMP_HEADER.length);
        addText(result, 'XMP', decodeText(xmp, truncated));
      }
    } else if (marker === 0xfe) {
      addText(result, 'COM', decodeText(body, truncated));
    }

    offset += 2 + size;
  }
}

/**
 * @param {Uint8Array} bytes
 * @returns {Promise<{
 *   format: 'webp'|'png'|'jpeg'|null,
 *   exif: Uint8Array|null,
 *   texts: {key: string, text: string}[],
 *   hasAlpha: boolean,
 * }>}
 */
export default async function readContainer(bytes) {
  const result = { format: null, exif: null, texts: [], hasAlpha: false };

  if (matches(bytes, 0, 'RIFF') && matches(bytes, 8, 'WEBP')) {
    result.format = 'webp';
    readWebp(bytes, result);
  } else if (matches(bytes, 0, PNG_SIGNATURE)) {
    result.format = 'png';
    await readPng(bytes, result);
  } else if (matches(bytes, 0, [0xff, 0xd8, 0xff])) {
    result.format = 'jpeg';
    readJpeg(bytes, result);
  }

  return result;
}

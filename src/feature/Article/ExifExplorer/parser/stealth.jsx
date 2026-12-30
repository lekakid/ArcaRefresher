// NovelAI 등이 알파 채널의 최하위 비트에 숨긴 생성 정보(stealth pnginfo)를 읽는다.
// 비트는 열 우선(x가 바깥, y가 안쪽) 순서이고 MSB부터 바이트로 묶는다.

import { decodeText, inflate, MAX_INFLATED } from './container';

const COMPRESSED = 'stealth_pngcomp';
const PLAIN = 'stealth_pnginfo';
const SIGNATURE_LENGTH = COMPRESSED.length;
// 서명 뒤에 오는 빅엔디언 비트 길이
const LENGTH_BYTES = 4;
const HEADER_BITS = (SIGNATURE_LENGTH + LENGTH_BYTES) * 8;

// 앞에서부터 요청한 바이트만큼 차례로 꺼내는 함수를 만든다.
function createReader({ data, width, height }) {
  let x = 0;
  let y = 0;

  return (length) => {
    const bytes = new Uint8Array(length);
    for (let i = 0; i < length; i += 1) {
      let byte = 0;
      for (let bit = 0; bit < 8; bit += 1) {
        byte = (byte << 1) | (data[(y * width + x) * 4 + 3] & 1);
        y += 1;
        if (y === height) {
          y = 0;
          x += 1;
        }
      }
      bytes[i] = byte;
    }
    return bytes;
  };
}

/**
 * RGBA 픽셀에서 숨은 텍스트를 꺼낸다.
 * @param {{data: Uint8ClampedArray|Uint8Array, width: number, height: number}} image
 * @returns {Promise<string|null>} 숨은 정보가 없거나 손상됐으면 null
 */
export async function readStealth(image) {
  const capacity = image.width * image.height;
  if (capacity < HEADER_BITS) return null;

  const read = createReader(image);
  const signature = String.fromCharCode(...read(SIGNATURE_LENGTH));
  if (signature !== COMPRESSED && signature !== PLAIN) return null;

  try {
    const bits = new DataView(read(LENGTH_BYTES).buffer).getUint32(0);
    if (bits % 8 !== 0 || bits > capacity - HEADER_BITS) {
      throw new Error(`데이터 길이가 올바르지 않음: ${bits}`);
    }
    if (bits / 8 > MAX_INFLATED) throw new Error('데이터 크기가 너무 큼');

    let bytes = read(bits / 8);
    if (signature === COMPRESSED) bytes = await inflate(bytes, 'gzip');
    return decodeText(bytes);
  } catch (error) {
    console.warn('[ExifExplorer] 숨은 정보가 손상됨', error);
    return null;
  }
}

/**
 * 이미지를 디코딩해 RGBA 픽셀을 얻는다.
 * @param {Blob} blob
 * @returns {Promise<ImageData>}
 */
export async function decodePixels(blob) {
  const bitmap = await createImageBitmap(blob);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.drawImage(bitmap, 0, 0);
    return context.getImageData(0, 0, canvas.width, canvas.height);
  } finally {
    bitmap.close();
  }
}

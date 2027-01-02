// PNG, EXIF, WebP 컨테이너를 만들고 생성 정보를 넣는다.
import zlib from 'node:zlib';

const PNG_SIGNATURE = Buffer.from('89504e470d0a1a0a', 'hex');

const uint32 = (value) => {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32BE(value);
  return buffer;
};

function pngChunk(type, body) {
  const tagged = Buffer.concat([Buffer.from(type, 'latin1'), body]);
  return Buffer.concat([
    uint32(body.length),
    tagged,
    uint32(zlib.crc32(tagged)),
  ]);
}

/**
 * @param {{width: number, height: number, data: Buffer}} image RGBA 픽셀
 * @param {{texts?: [string, string][], alpha?: boolean}} [options]
 *   texts의 값은 latin1만 쓴다.
 */
export function encodePng(image, { texts = [], alpha = false } = {}) {
  const { width, height, data } = image;
  const channels = alpha ? 4 : 3;
  // 줄마다 앞의 1바이트는 필터 종류(0)
  const raw = Buffer.alloc((width * channels + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const row = y * (width * channels + 1) + 1;
    for (let x = 0; x < width; x += 1) {
      const from = (y * width + x) * 4;
      data.copy(raw, row + x * channels, from, from + channels);
    }
  }
  const header = Buffer.concat([
    uint32(width),
    uint32(height),
    Buffer.from([8, alpha ? 6 : 2, 0, 0, 0]),
  ]);

  return Buffer.concat([
    PNG_SIGNATURE,
    pngChunk('IHDR', header),
    ...texts.map(([key, text]) =>
      pngChunk('tEXt', Buffer.from(`${key}\0${text}`, 'latin1')),
    ),
    pngChunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// 알파 채널 최하위 비트에 열 우선 순서로 숨긴다(stealth_pngcomp).
export function hideStealth({ width, height, data }, text) {
  const packed = zlib.gzipSync(Buffer.from(text, 'utf8'), { level: 9 });
  const bytes = Buffer.concat([
    Buffer.from('stealth_pngcomp', 'latin1'),
    uint32(packed.length * 8),
    packed,
  ]);
  if (bytes.length * 8 > width * height) {
    throw new Error('숨길 정보가 그림보다 큽니다.');
  }
  for (let i = 0; i < bytes.length * 8; i += 1) {
    const bit = (bytes[i >> 3] >> (7 - (i % 8))) & 1;
    const x = Math.floor(i / height);
    const y = i % height;
    data[(y * width + x) * 4 + 3] = 254 | bit;
  }
}

const short = (tag, value) => {
  const data = Buffer.alloc(2);
  data.writeUInt16BE(value);
  return { tag, type: 3, count: 1, data };
};
const rationals = (tag, ...pairs) => ({
  tag,
  type: 5,
  count: pairs.length,
  data: Buffer.concat(pairs.flat().map(uint32)),
});
const ascii = (tag, text) => {
  const data = Buffer.from(`${text}\0`, 'utf8');
  return { tag, type: 2, count: data.length, data };
};
const userComment = (text) => {
  const data = Buffer.concat([
    Buffer.from('UNICODE\0', 'latin1'),
    Buffer.from(text, 'utf16le').swap16(),
  ]);
  return { tag: 0x9286, type: 7, count: data.length, data };
};

// start 위치에 놓일 IFD 하나. 4바이트를 넘는 값은 항목 표 뒤에 둔다.
function buildIfd(entries, start) {
  const sorted = [...entries].sort((a, b) => a.tag - b.tag);
  const table = Buffer.alloc(2 + sorted.length * 12 + 4);
  table.writeUInt16BE(sorted.length);
  const values = [];
  let offset = start + table.length;

  sorted.forEach(({ tag, type, count, data }, i) => {
    const at = 2 + i * 12;
    table.writeUInt16BE(tag, at);
    table.writeUInt16BE(type, at + 2);
    table.writeUInt32BE(count, at + 4);
    if (data.length <= 4) {
      data.copy(table, at + 8);
      return;
    }
    table.writeUInt32BE(offset, at + 8);
    const padded = Buffer.alloc(data.length + (data.length % 2));
    data.copy(padded);
    values.push(padded);
    offset += padded.length;
  });

  return Buffer.concat([table, ...values]);
}

// 빅엔디언 TIFF. 하위 IFD는 IFD0 뒤에 차례로 붙인다.
function buildTiff(entries, children = []) {
  const pointer = (tag, value) => ({
    tag,
    type: 4,
    count: 1,
    data: uint32(value),
  });
  const withPointers = (offsets) => [
    ...entries,
    ...children.map((child, i) => pointer(child.tag, offsets[i])),
  ];
  let offset = 8 + buildIfd(withPointers(children.map(() => 0)), 8).length;
  const offsets = [];
  const blocks = children.map((child) => {
    offsets.push(offset);
    const block = buildIfd(child.entries, offset);
    offset += block.length;
    return block;
  });

  return Buffer.concat([
    Buffer.from('4d4d002a00000008', 'hex'),
    buildIfd(withPointers(offsets), 8),
    ...blocks,
  ]);
}

const EXIF_IFD = 0x8769;
const GPS_IFD = 0x8825;

/** A1111이 JPEG에 쓰는 방식 */
export const userCommentExif = (text) =>
  buildTiff([], [{ tag: EXIF_IFD, entries: [userComment(text)] }]);

/** ComfyUI가 WebP에 쓰는 방식. 0x0110부터 거꾸로 태그를 쓴다. */
export const comfyExif = (prompt, workflow) =>
  buildTiff([
    ascii(0x0110, `prompt:${prompt}`),
    ascii(0x010f, `workflow:${workflow}`),
  ]);

/** 가짜 카메라의 촬영 정보. GPS는 있다는 것만 보이게 좌표를 0으로 둔다. */
export const cameraExif = () => {
  const zero = [
    [0, 1],
    [0, 1],
    [0, 1],
  ];
  return buildTiff(
    [
      ascii(0x010f, 'FixtureCam'),
      ascii(0x0110, 'FC-1 Test Camera'),
      ascii(0x0132, '2020:01:02 03:04:05'),
    ],
    [
      {
        tag: EXIF_IFD,
        entries: [
          rationals(0x829a, [1, 250]),
          rationals(0x829d, [28, 10]),
          short(0x8827, 200),
          ascii(0x9003, '2020:01:02 03:04:05'),
          rationals(0x920a, [35, 1]),
          ascii(0xa434, 'FC Test Lens 35mm'),
        ],
      },
      {
        tag: GPS_IFD,
        entries: [
          ascii(0x0001, 'N'),
          rationals(0x0002, ...zero),
          ascii(0x0003, 'E'),
          rationals(0x0004, ...zero),
        ],
      },
    ],
  );
};

/** SOI 바로 뒤에 EXIF(APP1)를 넣는다. */
export function addJpegExif(jpeg, tiff) {
  const body = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]);
  const header = Buffer.from([0xff, 0xe1, 0, 0]);
  header.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([jpeg.subarray(0, 2), header, body, jpeg.subarray(2)]);
}

function webpChunk(type, body) {
  const header = Buffer.alloc(8);
  header.write(type, 'latin1');
  header.writeUInt32LE(body.length, 4);
  return Buffer.concat([header, body, Buffer.alloc(body.length % 2)]);
}

/** 단순 형식의 WebP(청크 하나)를 확장 형식으로 바꾸고 EXIF를 붙인다. */
export function addWebpExif(webp, tiff, { width, height }) {
  const type = webp.toString('latin1', 12, 16);
  if (type !== 'VP8 ' && type !== 'VP8L') {
    throw new Error(`예상하지 못한 WebP 구조: ${type}`);
  }
  const extended = Buffer.alloc(10);
  extended[0] = 0x08; // EXIF 있음
  extended.writeUIntLE(width - 1, 4, 3);
  extended.writeUIntLE(height - 1, 7, 3);
  const body = Buffer.concat([
    Buffer.from('WEBP', 'latin1'),
    webpChunk('VP8X', extended),
    webp.subarray(12),
    webpChunk('EXIF', tiff),
  ]);
  return webpChunk('RIFF', body);
}

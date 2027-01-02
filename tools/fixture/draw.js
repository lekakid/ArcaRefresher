// 확인용 그림을 픽셀로 직접 그린다. 실행마다 결과가 같아야 한다.

// 5x7 글꼴. 글자마다 왼쪽 열부터 5바이트이고 아래 비트가 위쪽이다.
const FONT = {
  ' ': '0000000000',
  '#': '147f147f14',
  '-': '0808080808',
  '.': '0060600000',
  0: '3e5149453e',
  1: '00427f4000',
  2: '4261514946',
  3: '2141454b31',
  4: '1814127f10',
  5: '2745454539',
  6: '3c4a494930',
  7: '0171090503',
  8: '3649494936',
  9: '064949291e',
  A: '7e1111117e',
  B: '7f49494936',
  C: '3e41414122',
  D: '7f4141221c',
  E: '7f49494941',
  F: '7f09090901',
  G: '3e4149497a',
  H: '7f0808087f',
  I: '00417f4100',
  J: '2040413f01',
  K: '7f08142241',
  L: '7f40404040',
  M: '7f020c027f',
  N: '7f0408107f',
  O: '3e4141413e',
  P: '7f09090906',
  Q: '3e4151215e',
  R: '7f09192946',
  S: '4649494931',
  T: '01017f0101',
  U: '3f4040403f',
  V: '1f2040201f',
  W: '3f4038403f',
  X: '6314081463',
  Y: '0708700807',
  Z: '6151494543',
};

const PALETTE = [
  [38, 70, 130],
  [30, 110, 95],
  [140, 70, 40],
  [95, 55, 125],
  [125, 45, 70],
  [55, 90, 45],
];

function createCanvas(width, height) {
  const data = Buffer.alloc(width * height * 4, 255);
  const put = (x, y, [r, g, b]) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const offset = (y * width + x) * 4;
    data[offset] = r;
    data[offset + 1] = g;
    data[offset + 2] = b;
  };
  const rect = (left, top, w, h, color) => {
    for (let y = top; y < top + h; y += 1) {
      for (let x = left; x < left + w; x += 1) put(x, y, color);
    }
  };
  const circle = (cx, cy, radius, color) => {
    for (let y = -radius; y <= radius; y += 1) {
      const half = Math.floor(Math.sqrt(radius * radius - y * y));
      rect(cx - half, cy + y, half * 2 + 1, 1, color);
    }
  };
  const text = (left, top, value, scale, color) => {
    [...value].forEach((char, index) => {
      const glyph = FONT[char];
      if (!glyph) throw new Error(`글꼴에 없는 글자: ${char}`);
      for (let column = 0; column < 5; column += 1) {
        const bits = parseInt(glyph.slice(column * 2, column * 2 + 2), 16);
        for (let row = 0; row < 7; row += 1) {
          if (bits & (1 << row)) {
            const x = left + (index * 6 + column) * scale;
            rect(x, top + row * scale, scale, scale, color);
          }
        }
      }
    });
  };

  return { width, height, data, rect, circle, text };
}

// 가운데에 글자 줄들을 어두운 상자와 함께 그린다.
function drawLabel(canvas, lines, centerY) {
  const { width, height } = canvas;
  const longest = Math.max(...lines.map((line) => line.length));
  const scale = Math.max(
    1,
    Math.min(
      Math.floor((width * 0.9) / (longest * 6)),
      Math.floor(height / (lines.length * 10)),
      8,
    ),
  );
  const boxWidth = (longest * 6 + 1) * scale;
  const boxHeight = (lines.length * 10 - 1) * scale;
  const top = Math.round(centerY - boxHeight / 2);
  canvas.rect(
    Math.round((width - boxWidth) / 2),
    top,
    boxWidth,
    boxHeight,
    [20, 20, 20],
  );
  lines.forEach((line, i) => {
    const left = Math.round((width - (line.length * 6 - 1) * scale) / 2);
    canvas.text(left, top + (i * 10 + 1) * scale, line, scale, [255, 255, 255]);
  });
}

/**
 * 하늘 그라데이션과 해, 산으로 된 풍경에 파일 번호와 형식을 적는다.
 * @param {{number: number, format: string, width: number, height: number}} spec
 */
export function drawPicture({ number, format, width, height }) {
  const canvas = createCanvas(width, height);
  const base = PALETTE[number % PALETTE.length];

  for (let y = 0; y < height; y += 1) {
    const mix = y / height;
    const color = base.map((c) => Math.round(c + (235 - c) * mix));
    canvas.rect(0, y, width, 1, color);
  }
  const unit = Math.min(width, height);
  canvas.circle(
    Math.round(width * 0.8),
    Math.round(unit * 0.2),
    Math.round(unit * 0.1),
    [250, 215, 110],
  );
  for (let x = 0; x < width; x += 1) {
    const phase = ((x / unit) * 1.7 + number * 0.31) % 1;
    const peak = Math.round(unit * 0.3 * (1 - Math.abs(phase - 0.5) * 2));
    const top = height - Math.round(unit * 0.08) - peak;
    canvas.rect(x, top, 1, height - top, base);
  }

  const id = `#${String(number).padStart(2, '0')}`;
  const size = `${width}X${height}`;
  // 아이콘 크기는 번호와 한 변의 길이만 적는다.
  const lines = width < 100 ? [id, String(width)] : [id, format, size];
  // 세로로 긴 그림은 어디를 보는지 알 수 있게 여러 번 적는다.
  const repeat = Math.max(1, Math.round(height / width / 1.2));
  for (let i = 0; i < repeat; i += 1) {
    const part = repeat > 1 ? [...lines, `${i + 1} - ${repeat}`] : lines;
    drawLabel(canvas, part, (height / repeat) * (i + 0.5));
  }

  return canvas;
}

/** 움직이는 그림의 한 장면. 진행 막대와 장면 번호가 바뀐다. */
export function drawFrame({ number, format, width, height }, index, total) {
  const canvas = drawPicture({ number, format, width, height });
  const size = Math.round(height / 8);
  const x = Math.round(((width - size) * index) / (total - 1));
  canvas.rect(0, height - size, width, size, [20, 20, 20]);
  canvas.rect(x, height - size, size, size, [250, 215, 110]);
  canvas.text(8, 8, String(index + 1), 3, [255, 255, 255]);
  return canvas;
}

// 색상 표현 변환. 내부 표현은 HSVA { h: 0~360, s: 0~100, v: 0~100, a: 0~1 }
const HEX = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

export function rgbToHsva({ r, g, b, a = 1 }) {
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  let h = 0;
  if (delta !== 0) {
    if (max === r) h = (g - b) / delta;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
  }
  return {
    h: (h * 60 + 360) % 360,
    s: max === 0 ? 0 : (delta / max) * 100,
    v: (max / 255) * 100,
    a,
  };
}

export function hsvaToRgb({ h, s, v, a }) {
  const channel = (n) => {
    const k = (n + h / 60) % 6;
    const ratio = 1 - (s / 100) * Math.max(0, Math.min(k, 4 - k, 1));
    return (v / 100) * ratio * 255;
  };
  return { r: channel(5), g: channel(3), b: channel(1), a };
}

export function hsvaToHsl({ h, s, v, a }) {
  const value = v / 100;
  const l = value * (1 - s / 200);
  const range = Math.min(l, 1 - l);
  return {
    h,
    s: range === 0 ? 0 : ((value - l) / range) * 100,
    l: l * 100,
    a,
  };
}

export function hslToHsva({ h, s, l, a }) {
  const light = l / 100;
  const v = light + (s / 100) * Math.min(light, 1 - light);
  return {
    h,
    s: v === 0 ? 0 : 200 * (1 - light / v),
    v: v * 100,
    a,
  };
}

export function hexToHsva(hex) {
  const match = HEX.exec(hex ?? '');
  if (!match) return null;

  let digits = match[1];
  if (digits.length < 6) digits = digits.replace(/./g, '$&$&');
  const [r, g, b, a = 255] = digits.match(/../g).map((x) => parseInt(x, 16));

  return rgbToHsva({ r, g, b, a: a / 255 });
}

export function hsvaToHex(hsva, { alpha = false } = {}) {
  const { r, g, b, a } = hsvaToRgb(hsva);
  const bytes = [r, g, b];
  if (alpha && Math.round(a * 255) < 255) bytes.push(a * 255);

  return `#${bytes
    .map((x) => Math.round(x).toString(16).padStart(2, '0'))
    .join('')}`;
}

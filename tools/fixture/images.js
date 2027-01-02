// 미디어 파일의 목록, 생성 방법, 파서가 읽어야 하는 내용
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { drawFrame, drawPicture } from './draw.js';
import {
  addJpegExif,
  addWebpExif,
  cameraExif,
  comfyExif,
  encodePng,
  hideStealth,
  userCommentExif,
} from './metadata.js';

const PROMPT = 'a quiet mountain lake at sunrise, soft mist, landscape';
const NEGATIVE = 'blurry, low quality';
// 2^53보다 큰 시드. 일반 JSON 해석으로는 값이 달라진다.
export const COMFY_SEED = '12345678901234567';

const novelAIComment = () =>
  JSON.stringify({
    prompt: PROMPT,
    uc: NEGATIVE,
    steps: 28,
    height: 640,
    width: 640,
    scale: 5,
    seed: 1234567890,
    sampler: 'k_euler_ancestral',
  });

const novelAITexts = () => [
  ['Title', 'AI generated image'],
  ['Description', PROMPT],
  ['Software', 'NovelAI'],
  ['Source', 'NovelAI Diffusion Fixture'],
  ['Comment', novelAIComment()],
];

const parameters = () =>
  [
    PROMPT,
    `Negative prompt: ${NEGATIVE}`,
    'Steps: 20, Sampler: Euler a, CFG scale: 7, Seed: 987654321, Size: 640x640, Model: fixture-model',
  ].join('\n');

// 큰 정수는 JSON.stringify로 옮길 수 없어 표시를 바꿔 넣는다.
const comfyPrompt = () =>
  JSON.stringify({
    3: {
      class_type: 'KSampler',
      inputs: {
        seed: '@SEED@',
        steps: 20,
        cfg: 7,
        sampler_name: 'euler',
        positive: ['6', 0],
        negative: ['7', 0],
      },
    },
    6: { class_type: 'CLIPTextEncode', inputs: { text: PROMPT } },
    7: { class_type: 'CLIPTextEncode', inputs: { text: NEGATIVE } },
  }).replace('"@SEED@"', COMFY_SEED);

const comfyWorkflow = () =>
  JSON.stringify({
    last_node_id: 7,
    nodes: [{ id: 3, type: 'KSampler', widgets_values: ['@SEED@', 'fixed'] }],
    links: [],
    version: 0.4,
  }).replace('"@SEED@"', COMFY_SEED);

// NovelAI와 A1111은 같은 구역으로 나온다.
const PROMPT_SECTIONS = ['Prompt', 'Negative prompt', '설정'];
const COMFY = ['ComfyUI prompt', 'ComfyUI workflow'];

/**
 * sections는 파서가 만들어야 하는 구역 제목, hidden은 알파 채널에서 읽어야 하는 구역이다.
 */
export const IMAGES = [
  { file: '01-wide.png', number: 1, format: 'PNG', size: [1600, 600] },
  { file: '02-tall.png', number: 2, format: 'PNG', size: [600, 4000] },
  { file: '03-small.png', number: 3, format: 'PNG', size: [48, 48] },
  { file: '04-plain.png', number: 4, format: 'PNG', size: [800, 600] },
  { file: '05-plain.jpg', number: 5, format: 'JPEG', size: [800, 600] },
  { file: '06-plain.webp', number: 6, format: 'WEBP', size: [800, 600] },
  {
    file: '10-nai.png',
    number: 10,
    format: 'PNG NAI',
    size: [640, 640],
    texts: novelAITexts,
    sections: PROMPT_SECTIONS,
  },
  {
    file: '11-nai-stealth.png',
    number: 11,
    format: 'PNG STEALTH',
    size: [640, 640],
    stealth: () => JSON.stringify(Object.fromEntries(novelAITexts())),
    hidden: PROMPT_SECTIONS,
  },
  {
    file: '12-a1111.png',
    number: 12,
    format: 'PNG A1111',
    size: [640, 640],
    texts: () => [['parameters', parameters()]],
    sections: PROMPT_SECTIONS,
  },
  {
    file: '13-a1111.jpg',
    number: 13,
    format: 'JPEG A1111',
    size: [640, 640],
    exif: () => userCommentExif(parameters()),
    sections: PROMPT_SECTIONS,
  },
  {
    file: '14-comfy.png',
    number: 14,
    format: 'PNG COMFYUI',
    size: [640, 640],
    texts: () => [
      ['prompt', comfyPrompt()],
      ['workflow', comfyWorkflow()],
    ],
    sections: COMFY,
  },
  {
    file: '15-comfy.webp',
    number: 15,
    format: 'WEBP COMFYUI',
    size: [640, 640],
    exif: () => comfyExif(comfyPrompt(), comfyWorkflow()),
    sections: COMFY,
  },
  {
    file: '16-camera.jpg',
    number: 16,
    format: 'JPEG CAMERA',
    size: [960, 640],
    exif: cameraExif,
    sections: ['촬영 정보'],
  },
];

export const ANIMATIONS = [
  { file: '07-anim.gif', number: 7, format: 'GIF', size: [320, 240] },
  { file: '08-sound.mp4', number: 8, format: 'MP4 SOUND', size: [640, 360] },
  { file: '09-silent.mp4', number: 9, format: 'MP4 SILENT', size: [640, 360] },
];

export const SPECIAL_IMAGES = [
  { file: '17-tiny.png', number: 17, format: 'PNG', size: [640, 640] },
  { file: '18-normal.png', number: 18, format: 'PNG', size: [800, 600] },
];

// 시각이나 인코더 정보가 남지 않게 해 실행마다 같은 파일을 만든다.
export function ffmpeg(args, input) {
  return execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-y', ...args], {
    input,
    maxBuffer: 128 * 1024 * 1024,
  });
}
const BITEXACT = [
  '-map_metadata',
  '-1',
  '-fflags',
  '+bitexact',
  '-flags:v',
  '+bitexact',
  '-flags:a',
  '+bitexact',
  '-threads',
  '1',
];

function encodeRaw(frames, [width, height], rate, extra, output) {
  const raw = [
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgba',
    '-s',
    `${width}x${height}`,
  ];
  ffmpeg(
    [...raw, '-r', String(rate), '-i', 'pipe:0', ...extra, ...BITEXACT, output],
    Buffer.concat(frames),
  );
}

export function writeImage(spec, output) {
  const {
    size: [width, height],
  } = spec;
  const canvas = drawPicture({ ...spec, width, height });
  const extension = path.extname(output);

  if (extension === '.png') {
    if (spec.stealth) hideStealth(canvas, spec.stealth());
    fs.writeFileSync(
      output,
      encodePng(canvas, {
        texts: spec.texts?.(),
        alpha: Boolean(spec.stealth),
      }),
    );
    return;
  }

  const codec =
    extension === '.jpg'
      ? ['-c:v', 'mjpeg', '-q:v', '3', '-pix_fmt', 'yuvj420p']
      : ['-c:v', 'libwebp', '-lossless', '1'];
  encodeRaw([canvas.data], spec.size, 1, ['-frames:v', '1', ...codec], output);
  if (!spec.exif) return;

  const encoded = fs.readFileSync(output);
  fs.writeFileSync(
    output,
    extension === '.jpg'
      ? addJpegExif(encoded, spec.exif())
      : addWebpExif(encoded, spec.exif(), { width, height }),
  );
}

export function writeAnimation(spec, output) {
  const {
    size: [width, height],
  } = spec;
  const gif = output.endsWith('.gif');
  const rate = gif ? 6 : 15;
  const total = gif ? 12 : 45;
  const frames = Array.from(
    { length: total },
    (_, i) => drawFrame({ ...spec, width, height }, i, total).data,
  );

  let extra;
  if (gif) {
    extra = [
      '-filter_complex',
      'split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=none',
      '-loop',
      '0',
    ];
  } else {
    const video = ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26'];
    extra = spec.file.includes('sound')
      ? [
          '-f',
          'lavfi',
          '-i',
          `sine=frequency=440:sample_rate=44100:duration=${total / rate}`,
          ...video,
          '-c:a',
          'aac',
          '-b:a',
          '96k',
          '-af',
          'volume=0.5',
        ]
      : [...video, '-an'];
    extra.push('-movflags', '+faststart');
  }
  encodeRaw(frames, spec.size, rate, extra, output);
}

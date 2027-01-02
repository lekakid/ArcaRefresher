// build.js의 결과를 실제 src의 파서로 검사한다. 하나라도 다르면 종료 코드 1.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

import { createServer } from 'vite';

import { COMFY_SEED, ffmpeg, IMAGES, SPECIAL_IMAGES } from './images.js';
import { BASE64_CASES, COMMENT_LINKS, POSTS } from './posts.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const outputDir = path.join(root, '.inspect', 'fixture');
const failures = [];
let count = 0;

function check(name, actual, expected) {
  count += 1;
  if (isDeepStrictEqual(actual, expected)) return;
  failures.push(
    `${name}\n  기대: ${JSON.stringify(expected)}\n  실제: ${JSON.stringify(actual)}`,
  );
}

const read = (name) => fs.readFileSync(path.join(outputDir, name));

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: '\u00a0' };

// src/feature/Article/Base64/func/replaceText.jsx의 collectText와 같은 규칙.
// 이 도구가 만든 단순한 HTML만 다룬다.
function toText(html) {
  const isCodeLink = (inner) =>
    /^[A-Za-z0-9+/]*={0,2}$/.test(
      inner.replace(/<[^>]*>/g, '').replace(/\s/g, ''),
    );

  return (
    html
      // 태그 사이의 줄바꿈은 블록 경계로 이미 처리된다.
      .replace(/>\n</g, '><')
      .replace(/<a\b[^>]*>(.*?)<\/a>/g, (_, inner) =>
        isCodeLink(inner) ? inner : '\uFFFC',
      )
      .replace(/<(img|video)\b[^>]*>(<\/video>)?/g, '\uFFFC')
      .replace(/<br\s*\/?>/g, '\n')
      .replace(/<\/?(p|h3|hr)\b[^>]*>/g, '\n')
      .replace(/<[^>]*>/g, '')
      .replace(/&(\w+);/g, (all, name) => ENTITIES[name] ?? all)
  );
}

const summarize = (codes) =>
  codes.map(({ segments }) => {
    const links = segments.filter((s) => s.type === 'link').map((s) => s.href);
    if (links.length) return { links };
    return { invalid: segments.map((s) => s.text).join('') };
  });

async function checkImages(load) {
  const { default: readContainer } = await load('container');
  const { default: readExif } = await load('exif');
  const { default: buildSections, expand } = await load('prompt');
  const { readStealth } = await load('stealth');
  const { parseMetadata } = await load('index');

  const all = [
    ...IMAGES.map((spec) => ({ ...spec, folder: 'media' })),
    ...SPECIAL_IMAGES.map((spec) => ({ ...spec, folder: 'special' })),
  ];
  for (const spec of all) {
    const name = `${spec.folder}/${spec.file}`;
    const bytes = read(name);
    const result = await parseMetadata(new Blob([bytes]));
    const format = { '.png': 'png', '.jpg': 'jpeg', '.webp': 'webp' }[
      path.extname(spec.file)
    ];
    check(`${name} 형식`, result.format, format);
    check(
      `${name} 구역`,
      result.sections.map((s) => s.title),
      spec.sections ?? [],
    );

    if (spec.hidden) {
      check(`${name} 알파 채널`, result.hasAlpha, true);
      const [width, height] = spec.size;
      const data = ffmpeg([
        '-i',
        path.join(outputDir, name),
        '-f',
        'rawvideo',
        '-pix_fmt',
        'rgba',
        'pipe:1',
      ]);
      const text = await readStealth({ data, width, height });
      const exif = { tags: {}, userComments: [], hasGps: false };
      const { sections } = buildSections(
        text ? expand('숨은 정보', text) : [],
        exif,
      );
      check(
        `${name} 숨은 구역`,
        sections.map((s) => s.title),
        spec.hidden,
      );
    }

    if (spec.sections?.includes('ComfyUI prompt')) {
      const nodes = result.sections.find((s) => s.nodes)?.nodes;
      const seed = nodes?.find((n) => n.classType === 'KSampler')?.inputs.seed;
      check(`${name} 시드`, String(seed), COMFY_SEED);
      // 원본 바이트에서도 시드가 그대로인지 확인한다.
      const { texts, exif } = await readContainer(new Uint8Array(bytes));
      const raw = [
        ...texts.map((t) => t.text),
        readExif(exif).tags.model ?? '',
      ].join('\n');
      check(`${name} 원문 시드`, raw.includes(COMFY_SEED), true);
    }
    if (spec.sections?.includes('촬영 정보')) {
      const labels = result.sections[0]?.fields.map((f) => f.label);
      check(`${name} 촬영 항목`, labels, [
        'Make',
        'Model',
        'LensModel',
        'DateTimeOriginal',
        'ExposureTime',
        'FNumber',
        'ISO',
        'FocalLength',
        'GPS',
      ]);
    }
  }
}

async function checkTexts(findCodes) {
  check(
    '텍스트 본문 Base64',
    summarize(findCodes(toText(read('text/body.html').toString()), 200)),
    BASE64_CASES.map(({ links, invalid }) => (links ? { links } : { invalid })),
  );

  const { comments } = JSON.parse(read('comment/comments.json'));
  check(
    '댓글 Base64',
    comments.flatMap((c) => summarize(findCodes(c.text, 5))),
    [{ links: COMMENT_LINKS }],
  );

  // 다른 본문에서는 코드가 나오면 안 된다.
  for (const name of ['comment', 'media', 'special']) {
    const html = read(`${name}/body.html`).toString();
    check(`${name} 본문 Base64`, findCodes(toText(html), 200).length, 0);
  }
}

function checkManifest() {
  const manifest = JSON.parse(read('manifest.json'));
  check('게시물 목록', Object.keys(manifest), Object.keys(POSTS));
  Object.entries(manifest).forEach(([name, post]) => {
    const html = read(post.body).toString();
    const slots = [...html.matchAll(/<p>\{\{(.+?)\}\}<\/p>/g)].map((m) => m[1]);
    check(
      `${name} 본문의 자리 표시`,
      [...new Set(slots)].sort(),
      [...post.media.map((m) => path.basename(m.file)), ...post.manual].sort(),
    );
    post.media.forEach(({ file }) => {
      check(`${file} 있음`, fs.existsSync(path.join(outputDir, file)), true);
    });
  });
}

if (!fs.existsSync(path.join(outputDir, 'manifest.json'))) {
  console.error('먼저 만드세요: node tools/fixture/build.js');
  process.exit(1);
}

// 개발 서버 설정은 필요 없다. 검사하는 모듈은 상대 경로로만 import한다.
const server = await createServer({
  root,
  configFile: false,
  appType: 'custom',
  logLevel: 'error',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});
try {
  const load = (file) =>
    server.ssrLoadModule(
      `/src/feature/Article/ExifExplorer/parser/${file}.jsx`,
    );
  const { findCodes } = await server.ssrLoadModule(
    '/src/feature/Article/Base64/func/decodeText.jsx',
  );
  await checkImages(load);
  await checkTexts(findCodes);
  checkManifest();
} finally {
  await server.close();
}

if (failures.length) {
  console.error(failures.join('\n'));
  console.error(`\n${count}개 중 ${failures.length}개 실패`);
  process.exit(1);
}
console.log(`${count}개 항목 확인`);

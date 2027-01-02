// 확인용 게시물의 재료를 .inspect/fixture/에 만든다. 사용법은 README.md를 따른다.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ANIMATIONS,
  IMAGES,
  SPECIAL_IMAGES,
  writeAnimation,
  writeImage,
} from './images.js';
import { COMMENTS, commentsMarkdown, MANUAL_COMMENTS, POSTS } from './posts.js';

const outputDir = fileURLToPath(
  new URL('../../.inspect/fixture/', import.meta.url),
);
// 이 도구가 만든 파일의 목록. 다시 만들 때 여기 적힌 것만 지운다.
const listFile = path.join(outputDir, '.generated.json');

try {
  execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
} catch {
  console.error('ffmpeg를 실행할 수 없습니다. 설치한 뒤 PATH에 추가하세요.');
  process.exit(1);
}

if (fs.existsSync(listFile)) {
  JSON.parse(fs.readFileSync(listFile, 'utf8')).forEach((name) => {
    fs.rmSync(path.join(outputDir, name), { force: true });
  });
}

const generated = [];
// 만들다 멈춰도 다음 실행에서 지울 수 있게 쓰기 전에 목록에 남긴다.
function prepare(name) {
  generated.push(name);
  const file = path.join(outputDir, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(listFile, JSON.stringify(generated, null, 2));
  return file;
}
const write = (name, content) => fs.writeFileSync(prepare(name), content);
const writeJson = (name, value) =>
  write(name, `${JSON.stringify(value, null, 2)}\n`);

IMAGES.forEach((spec) => writeImage(spec, prepare(`media/${spec.file}`)));
ANIMATIONS.forEach((spec) =>
  writeAnimation(spec, prepare(`media/${spec.file}`)),
);
SPECIAL_IMAGES.forEach((spec) =>
  writeImage(spec, prepare(`special/${spec.file}`)),
);

const manifest = {};
Object.entries(POSTS).forEach(([name, post]) => {
  write(`${name}/body.html`, post.body());
  manifest[name] = {
    env: post.env,
    title: post.title,
    body: `${name}/body.html`,
    // 올리는 순서. width, height가 없으면 원본 크기로 둔다.
    media: post.media.map((item) => ({
      ...item,
      file: `${name}/${item.file}`,
    })),
    manual: post.manual ?? [],
  };
});
writeJson('comment/comments.json', {
  comments: COMMENTS,
  manual: MANUAL_COMMENTS,
});
write('comment/comments.md', commentsMarkdown());
manifest.comment.comments = 'comment/comments.json';
writeJson('manifest.json', manifest);

const total = generated.reduce(
  (sum, name) => sum + fs.statSync(path.join(outputDir, name)).size,
  0,
);
console.log(
  `${generated.length}개 파일, ${(total / 1024 / 1024).toFixed(2)}MB: ${outputDir}`,
);

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import monkey from 'vite-plugin-monkey';
import { visualizer } from 'rollup-plugin-visualizer';

import { nightly, release } from './userscript.meta.js';
import pkg from './package.json' with { type: 'json' };

const srcDir = fileURLToPath(new URL('./src', import.meta.url));

// 주의: src 하위 이름이 npm 패키지 이름과 겹치면 src가 우선
const srcAliases = [
  ...new Set(
    fs
      .readdirSync(srcDir, { withFileTypes: true })
      .filter((e) => e.isDirectory() || /\.(jsx?|json)$/.test(e.name))
      .map((e) => (e.isDirectory() ? e.name : path.parse(e.name).name)),
  ),
].map((name) => ({
  find: new RegExp(`^${name}(?=/|$)`),
  replacement: path.join(srcDir, name),
}));

// 다음 마이너 버전에 한국 시간의 빌드 시각을 붙인다. 예: 3.45.0.nightly.202612301021
// 업데이트로 인식되도록 뒤에 나온 빌드의 버전이 항상 더 커야 한다.
function getNightlyVersion() {
  const [major, minor] = pkg.version.split('.').map(Number);
  const time = new Date(Date.now() + 9 * 60 * 60 * 1000)
    .toISOString()
    .replace(/\D/g, '')
    .slice(0, 12);

  return `${major}.${minor + 1}.0.nightly.${time}`;
}

// tools/inspect가 여러 dev 서버 중 자기 폴더의 서버를 찾을 때 쓴다.
const inspectRoot = {
  name: 'inspect-root',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__inspect/root', (_, res) => {
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ root: server.config.root }));
    });
  },
};

export default defineConfig(({ command, mode }) => {
  const isDebug = mode === 'development';
  const isAnalyze = mode === 'analyze';
  const isRelease = mode === 'production';
  const isNightly = mode === 'nightly';

  return {
    server: {
      port: 3000,
    },
    resolve: {
      alias: srcAliases,
    },
    optimizeDeps: {
      // 아이콘은 import 경로마다 별도 의존성이 되어, 추가할 때마다 전체를 다시 최적화하고 새로고침한다.
      exclude: ['@mui/icons-material'],
      include: [
        'react',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'react-dom',
        'react-dom/client',
        'vite-plugin-monkey/dist/client',
        '@mui/material',
        '@mui/material/SvgIcon',
      ],
    },
    build: {
      target: ['chrome146', 'firefox148'],
      minify: !isDebug,
      sourcemap: isDebug || isAnalyze,
      reportCompressedSize: false,
      license: {
        fileName: `ArcaRefresher${isNightly ? '.nightly' : ''}.user.js.LICENSE.txt`,
      },
    },
    plugins: [
      react(),
      inspectRoot,
      isDebug &&
        monkey({
          entry: 'src/index.jsx',
          userscript: {
            ...release,
            // 개발 서버에서는 모듈이 따로 실행되어 core/StartTiming/start가 body를 기다리는 동안
            // 다른 모듈이 먼저 실행된다.
            ...(command === 'serve' && { 'run-at': 'document-body' }),
          },
          build: {
            autoGrant: true,
          },
        }),
      isNightly &&
        monkey({
          entry: 'src/index.jsx',
          userscript: {
            ...nightly,
            version: getNightlyVersion(),
          },
          build: {
            fileName: 'ArcaRefresher.nightly.user.js',
            metaFileName: 'ArcaRefresher.nightly.meta.js',
            autoGrant: true,
          },
        }),
      (isRelease || isAnalyze) &&
        monkey({
          entry: 'src/index.jsx',
          userscript: release,
          build: {
            fileName: 'ArcaRefresher.user.js',
            metaFileName: 'ArcaRefresher.meta.js',
            autoGrant: true,
          },
        }),
      isAnalyze &&
        visualizer({
          template: 'raw-data',
          filename: 'dist/bundle-report.json',
          gzipSize: false,
        }),
      isAnalyze &&
        visualizer({
          template: 'treemap',
          filename: 'dist/bundle-report.html',
          gzipSize: false,
        }),
    ].filter(Boolean),
  };
});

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

export default defineConfig(({ mode }) => {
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
    build: {
      target: ['chrome117', 'firefox127'],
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
          userscript: release,
          build: {
            autoGrant: true,
          },
        }),
      isNightly &&
        monkey({
          entry: 'src/index.jsx',
          userscript: {
            ...nightly,
            version: `${pkg.version}.nightly.${Date.now()}`,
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

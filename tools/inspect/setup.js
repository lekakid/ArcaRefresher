/**
 * run.js의 --login, --tampermonkey가 쓰는 전용 프로필을 사람이 준비하는 창을 연다.
 *
 * 사용법
 *   node tools/inspect/setup.js [--firefox]
 *
 * 자동화 옵션과 원격 디버깅 없이 평소처럼 브라우저를 띄우고, 창이 닫힐 때까지 기다린다.
 * 로그인과 확장 설치는 사람이 직접 한다. 도구는 비밀번호를 받거나 다루지 않는다.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { findFirefox, firefoxPrefs, setWindowPosition } from './firefox.js';
import { findMonitor } from './monitor.js';
import { findChrome, lockProfile, profileDir } from './profile.js';
import { TAMPERMONKEY } from './tampermonkey.js';

function fail(message) {
  console.error(message);
  process.exit(1);
}

const { values } = parseArgs({
  options: { firefox: { type: 'boolean', default: false } },
});
const browserName = values.firefox ? 'firefox' : 'chrome';
const displayName = values.firefox ? 'Firefox' : 'Chrome';

const envFile = fileURLToPath(new URL('.env', import.meta.url));
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

const executable = values.firefox ? findFirefox() : findChrome();
if (!executable) fail(`설치된 ${displayName}가 없습니다.`);

['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK'].forEach((signal) => {
  process.on(signal, () => fail('중단했습니다.'));
});

let monitor;
const profile = profileDir(browserName);
try {
  monitor = findMonitor(process.env.INSPECT_MONITOR);
  lockProfile(browserName);
} catch (error) {
  fail(error.message);
}
fs.mkdirSync(profile, { recursive: true });

const urls = ['https://arca.live/', TAMPERMONKEY[browserName].store];
let args;
if (values.firefox) {
  // puppeteer 없이 띄우므로 필요한 설정은 직접 넣는다. puppeteer는 실행할 때 이 파일을
  // 백업하고 자기 설정을 쓴 뒤, 끝나면 되돌린다.
  const prefs = [
    'browser.bypassAutoTriggerActions',
    'security.enterprise_roots.enabled',
  ].map(
    (key) =>
      `user_pref(${JSON.stringify(key)}, ${JSON.stringify(firefoxPrefs[key])});\n`,
  );
  fs.writeFileSync(path.join(profile, 'user.js'), prefs.join(''));
  if (monitor) setWindowPosition(profile, monitor);
  args = [
    // Windows의 런처 프로세스가 먼저 끝나지 않게 한다.
    ...(process.platform === 'win32' ? ['--wait-for-browser'] : []),
    '-no-remote',
    '-profile',
    profile,
    ...urls,
  ];
} else {
  args = [
    `--user-data-dir=${profile}`,
    // puppeteer가 넘기는 값과 같아야 저장한 쿠키를 읽을 수 있다.
    '--password-store=basic',
    '--use-mock-keychain',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-mode',
    ...(monitor ? [`--window-position=${monitor.x},${monitor.y}`] : []),
    ...urls,
  ];
}

console.log(`프로필: ${profile}`);
console.log(
  [
    '',
    '열린 창에서 직접 하세요.',
    '1. arca.live에 로그인한다(로그인 상태 유지를 켠다).',
    '2. Tampermonkey를 설치한다. 이미 설치했으면 넘어간다.',
    values.firefox
      ? '3. --login 실행 뒤에는 Tampermonkey가 꺼져 있을 수 있다. --tampermonkey가 다시 켠다.'
      : '3. chrome://extensions 에서 Tampermonkey의 "세부정보"를 열고 "사용자 스크립트 허용"을 켠다.\n4. 설정의 "시작 그룹"은 "새 탭 페이지 열기"로 둔다.',
    '',
    '끝나면 창을 모두 닫으세요. 닫힐 때까지 기다립니다.',
  ].join('\n'),
);

const startedAt = Date.now();
const child = spawn(executable, args, { stdio: 'ignore' });
child.on('error', (error) =>
  fail(`${displayName}를 띄우지 못했습니다: ${error.message}`),
);
child.on('exit', () => {
  if (Date.now() - startedAt < 3000) {
    fail(
      '브라우저가 바로 끝났습니다. 이 프로필로 열린 창이 이미 있는지 확인하세요.',
    );
  }
  console.log('창이 닫혔습니다.');
});

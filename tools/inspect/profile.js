/**
 * 사람이 미리 준비한 전용 프로필의 위치, 설치된 Chrome, 사용 중 잠금.
 * run.js의 --login, --tampermonkey와 setup.js가 쓴다. 프로필은 지우지 않는다.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const workFolder = fileURLToPath(new URL('../../', import.meta.url));

/** 프로필과 잠금 파일을 두는 폴더. .env를 읽은 뒤에 부른다. */
function profileRoot() {
  return path.resolve(
    process.env.INSPECT_PROFILES ||
      path.join(os.homedir(), '.browser-test-profiles', 'arca-refresher'),
  );
}

export function profileDir(browserName) {
  return path.join(profileRoot(), browserName);
}

/** 브라우저가 한 번이라도 저장한 프로필인지 */
export function hasProfile(browserName) {
  const file = browserName === 'firefox' ? 'prefs.js' : 'Local State';
  return fs.existsSync(path.join(profileDir(browserName), file));
}

/**
 * Chrome이 시작할 때 지난 탭이나 지정한 주소를 여는 설정인지.
 * 그런 페이지는 요청 차단을 달기 전에 열리므로 이 설정으로는 실행하지 않는다.
 */
export function chromeOpensPagesOnStartup() {
  const file = path.join(profileDir('chrome'), 'Default', 'Preferences');
  if (!fs.existsSync(file)) return false;
  const { session } = JSON.parse(fs.readFileSync(file, 'utf8'));
  // 1은 이어서 열기, 4는 지정한 페이지 열기
  return [1, 4].includes(session?.restore_on_startup);
}

/** 설치된 정식 버전의 실행 파일. 없으면 undefined */
export function findChrome() {
  const windows = [
    process.env.ProgramFiles,
    process.env['ProgramFiles(x86)'],
    process.env.LOCALAPPDATA,
  ]
    .filter(Boolean)
    .map((dir) => path.join(dir, 'Google/Chrome/Application/chrome.exe'));
  const mac = ['/', os.homedir()].map((dir) =>
    path.join(
      dir,
      'Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ),
  );
  const linux = [
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/opt/google/chrome/chrome',
  ];
  const candidates = { win32: windows, darwin: mac }[process.platform] ?? linux;
  return candidates.find((file) => fs.existsSync(file));
}

function isAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === 'EPERM';
  }
}

function readText(file) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  }
}

/** 잠근 쪽이 살아 있으면 오류를 던진다. */
function assertStale(file, text) {
  let owner;
  try {
    owner = JSON.parse(text);
  } catch {
    // 만든 직후라 아직 내용을 쓰지 못했을 수 있다.
    if (Date.now() - fs.statSync(file).mtimeMs > 5000) return;
    throw new Error(`다른 실행이 막 프로필을 잠갔습니다: ${file}`);
  }
  if (!isAlive(owner.pid)) return;
  throw new Error(
    [
      `전용 프로필을 다른 실행이 쓰는 중입니다(pid ${owner.pid}).`,
      `작업 폴더: ${owner.cwd}`,
      `그 실행이 끝난 뒤 다시 실행하세요. 잠금 파일: ${file}`,
    ].join('\n'),
  );
}

/**
 * 브라우저별 프로필을 잠근다. 프로세스가 끝날 때 푼다.
 * 잠근 프로세스가 이미 죽었으면 가져온다.
 */
export function lockProfile(browserName) {
  const root = profileRoot();
  fs.mkdirSync(root, { recursive: true });
  const file = path.join(root, `${browserName}.lock`);
  const content = JSON.stringify({ pid: process.pid, cwd: workFolder });

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      fs.writeFileSync(file, content, { flag: 'wx' });
      process.on('exit', () => {
        if (readText(file) === content) fs.rmSync(file, { force: true });
      });
      return;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
    const text = readText(file);
    if (text === undefined) continue;
    assertStale(file, text);

    // 동시에 가져가려는 실행이 있어도 이름 바꾸기는 한쪽만 성공한다.
    const moved = `${file}.${process.pid}`;
    try {
      fs.renameSync(file, moved);
    } catch (error) {
      if (error.code === 'ENOENT') continue;
      throw error;
    }
    const taken = readText(moved);
    // 그 사이에 새로 잠근 것을 옮겼으면 돌려놓는다.
    if (taken !== text) fs.renameSync(moved, file);
    else fs.rmSync(moved);
  }
  throw new Error(`프로필을 잠그지 못했습니다: ${file}`);
}

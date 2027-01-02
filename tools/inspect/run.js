/**
 * dev 서버의 유저스크립트를 실제 arca.live에 넣고 일회용 확인 스크립트를 실행한다.
 * 자동화 테스트 도구가 아니라, 코드를 고친 뒤 직접 눈으로 검수하기 위한 도구다.
 *
 * 준비
 *   pnpm --dir tools/inspect install       # 처음 한 번
 *   pnpm exec vite --no-open               # 별도 터미널에서 켜 둔다. 도구는 서버를 켜거나 끄지 않는다.
 *   서버는 이 도구와 같은 폴더(워크트리)에서 켠다. 3000번부터 20개 포트에서 그 서버를 찾아 쓰므로
 *   다른 워크트리의 서버가 3000번을 쓰고 있어도 된다.
 *
 * 사용법
 *   node tools/inspect/run.js [--firefox] [--login | --tampermonkey [--install 파일]...]
 *                             [--timeout 초] .inspect/check.mjs
 *   전체 시간 제한은 기본 120초. 브라우저 창이 항상 뜬다(headless는 사이트의 봇 확인에 막힌다).
 *   기본은 Chrome이고, --firefox는 PC에 설치된 Firefox를 쓴다(내려받지 않는다).
 *
 * 전용 프로필(--login, --tampermonkey)
 *   먼저 node tools/inspect/setup.js [--firefox]로 사람이 로그인하고 Tampermonkey를 설치해 둔다.
 *   프로필은 ~/.browser-test-profiles/arca-refresher/{chrome,firefox}이고 .env의 INSPECT_PROFILES로
 *   바꾼다. 복사하지 않고 그대로 쓰며 지우지 않는다. PC에 설치된 Chrome과 Firefox를 쓰고,
 *   브라우저별로 한 번에 한 실행만 쓴다(잠금).
 *   --login         로그인한 프로필에 dev 코드를 주입한다. 확장 프로그램은 끈다(Firefox는 Tampermonkey만).
 *                   GM 저장소(localStorage의 __gm: 키)는 실행마다 첫 open에서 비운다.
 *                   그 밖의 저장값(IndexedDB 등)은 남는다. 로그인 상태가 아니면 실패한다.
 *   --tampermonkey  dev 서버와 주입 없이 빌드 결과물을 Tampermonkey에 설치해 실행한다.
 *                   기본은 dist/ArcaRefresher.nightly.user.js이고 --install을 여러 번 줄 수 있다.
 *                   빌드는 하지 않는다. 설치한 스크립트와 저장값은 프로필에 남는다.
 *                   open의 storage와 readStorage는 지원하지 않는다. 로그인은 요구하지 않는다.
 *
 * 창을 띄울 모니터(Windows 전용)
 *   tools/inspect/.env.example을 .env로 복사하고 INSPECT_MONITOR=2 처럼 적는다.
 *   주 모니터가 1번이고 나머지는 왼쪽부터 2번, 3번이다. 없으면 브라우저가 정한 위치에 뜬다.
 *   setup.js와 전용 프로필에도 적용하며, 지난 창 위치를 기억하므로 실행할 때마다 다시 지정한다.
 *
 * Firefox에서 다른 점
 *   - 서비스 워커를 끈다(요청을 가로챌 수 없다).
 *   - PC에 따로 등록한 인증서를 믿지 않는다. AdGuard 같은 HTTPS 필터가 Firefox를 거르면
 *     설치본 유저스크립트가 섞이므로 오류로 끝난다. 필터에서 Firefox를 제외해야 한다.
 *   - CORS, CSP 같은 브라우저 메시지와 iframe의 오류는 예외에서 빼고 개수만 출력한다.
 *     호출 스택이 없고 이름이 Error/Exception으로 끝나지 않는 Promise 거부도 여기에 섞인다.
 *
 * 확인 스크립트(.inspect는 커밋하지 않는다)
 *   export default async ({ open, reload, readStorage, openConfig, shot, log, browserName, articles }) => {
 *     const page = await open('/b/namurefresher', { storage: {} });
 *     await openConfig(page, { group: '게시판', menu: '자동 새로고침' });
 *     await shot(page, 'config');
 *     log(await readStorage(page, 'AutoRefresher'));
 *   };
 *
 * 제공 함수
 *   open(path, { storage })      새 탭을 열고 "리프레셔 설정" 버튼이 생기면 page(puppeteer)를 돌려준다.
 *                                storage는 { 저장 키: 값 } 형식의 GM 저장소 초깃값이다.
 *                                첫 로드 전에 한 번만 넣으며 reload 때 다시 넣지 않는다.
 *                                열린 탭의 상태와 어긋나지 않게 다른 탭을 닫고 넣는다.
 *                                공지 안내 카드와 사용 통계 동의 카드가 확인 화면을 가리지 않게
 *                                첫 open에서 안내를 보고 '보내지 않기'로 답한 값을 넣는다.
 *                                카드를 확인하려면 첫 open의 storage에 다음 값을 준다.
 *                                공지: { __Announcement__: { version: 2, guided: false } }
 *                                통계: { __UsageStats__: { version: 1, send: null } }
 *                                --tampermonkey에서는 storage와 readStorage를 쓸 수 없다.
 *   reload(page)                 새로고침하고 앱이 뜰 때까지 기다린다.
 *   readStorage(page, key)       GM 저장값. 없으면 undefined. 저장은 약 0.3초 늦게 기록된다.
 *   openConfig(page, {group, menu})  설정 창을 열고, 주면 해당 화면으로 이동한다.
 *   fill(page, selector, text)   입력창을 비우고 text를 입력한다. text가 ''이면 비우기만 한다.
 *                                입력창을 비울 때는 이 함수를 쓴다. click의 clickCount 옵션은 오류 없이
 *                                무시되어 이전 글자가 남고, locator.fill('')은 React 상태를 비우지 못한다.
 *   shot(page, name)             .inspect/output/name.png 로 저장하고 경로를 출력한다.
 *   log(...)                     결과 출력
 *   browserName                  'chrome' 또는 'firefox'
 *   articles                     확인용 게시물의 경로 { comment, media, text, special }.
 *                                .env의 INSPECT_ARTICLE_* 값이며, 비어 있는 것을 읽으면 오류가 난다.
 *                                예: open(articles.media, { storage: {} })
 *
 * 원칙
 *   - 실제 사이트다. 필요한 만큼만 열고, 도구와 확인 스크립트는 로그인하거나 글·댓글을
 *     제출하지 않는다. 로그인은 사람이 준비한 전용 프로필로만 한다.
 *   - arca.live로 가는 GET/HEAD/OPTIONS 이외 요청, 구독·알림·로그아웃·스크랩 주소는 항상 막고
 *     끝에 목록을 출력한다(/cdn-cgi/ 제외). 전용 프로필에서는 확장 프로그램의 요청도 막는다.
 *     끄는 방법은 없다. WebSocket 메시지는 막지 못한다.
 *   - 주입 방식의 다른 출처 GM_xmlhttpRequest는 Node가 보내며(gm.js) 위 규칙을 똑같이 적용한다.
 *   - 403/429/503이나 Cloudflare 확인 화면이 나오면 전체를 멈춘다(종료 코드 2). 바로 다시 실행하지 않는다.
 *   - 모든 탭은 같은 프로필을 쓴다(탭 간 동기화 확인 가능). 전용 프로필을 쓰지 않으면
 *     실행마다 새로 만든다.
 *   - 주입 방식에서는 페이지나 GM_openInTab이 새로 연 탭에 유저스크립트가 들어가지 않는다.
 *
 * 종료 코드: 0 정상, 1 예외·실패·시간 초과, 2 사이트 거부, 130 중단
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

import {
  createFirefoxProfile,
  explainFirefoxError,
  findFirefox,
  firefoxPrefs,
  guardFirefox,
  removeFirefoxProfile,
  setWindowPosition,
  watchFirefoxLogs,
} from './firefox.js';
import {
  createInjectionSource,
  createRelay,
  RELAY_NAME,
  STORAGE_PREFIX,
} from './gm.js';
import { findMonitor } from './monitor.js';
import {
  chromeOpensPagesOnStartup,
  findChrome,
  hasProfile,
  lockProfile,
  profileDir,
} from './profile.js';
import {
  guardChromeExtensions,
  guardFirefoxExtensions,
  installUserscripts,
  setFirefoxTampermonkey,
} from './tampermonkey.js';

const ORIGIN = 'https://arca.live';
const DEV_PORT = 3000;
const DEV_PORT_COUNT = 20;
const APP_SELECTOR = '.nav-control [title="리프레셔 설정"]';
const APP_TIMEOUT = 60000;
const LOGGED_IN_SELECTOR = 'nav .username > a[href*="@"]';
// 공지 안내 카드와 사용 통계 동의 카드가 확인 화면을 가리지 않게 한다.
const DEFAULT_STORAGE = {
  __Announcement__: { version: 2, guided: true },
  __UsageStats__: { version: 1, send: false },
};
const ERROR_DIALOG_TEXT = '모듈을 불러오는 중 처리하지 못하는 문제가 발생';
// 모두 GET으로도 상태가 바뀐다. /api/scrap은 스크랩을 켜고 끈다.
const STATE_CHANGING_PATH =
  /^\/b\/[^/]+\/(un)?(subscribe|notificate)\/?$|\/logout\/?$|^\/api\/scrap\/?$|^\/settings\/take_fixname\//i;
const RULES = {
  host: 'arca.live',
  passPath: '/cdn-cgi/',
  safeMethods: ['GET', 'HEAD', 'OPTIONS'],
  statePath: STATE_CHANGING_PATH.source,
};
const CHROME_PATTERNS = ['*://arca.live/*', '*://*.arca.live/*'].flatMap(
  (urlPattern) => [
    { urlPattern, requestStage: 'Request' },
    { urlPattern, requestStage: 'Response' },
  ],
);

const projectRoot = fs.realpathSync.native(
  fileURLToPath(new URL('../../', import.meta.url)),
);
const outputDir = fileURLToPath(
  new URL('../../.inspect/output/', import.meta.url),
);

const errors = [];
const blocked = new Map();
const pages = [];
let browser;
let browserName;
let displayName;
let devOrigin;
let firefoxProfile;
let readExtensionBlocked;
let loginMode = false;
let tampermonkeyMode = false;
let installed = [];
let skippedMessages = 0;
let lastPage;
let stopReason;
let finishing = false;
let nextNavigation = 0;

function fail(message) {
  console.error(message);
  process.exit(1);
}

/** 가려진 탭은 촬영이 끝나지 않을 수 있어 앞으로 가져오고 시간을 제한한다. */
async function capture(page, name) {
  const file = path.join(
    outputDir,
    `${name.replace(/[<>:"/\\|?*\p{Cc}]/gu, '_')}.png`,
  );
  fs.mkdirSync(outputDir, { recursive: true });
  const timeout = new AbortController();
  await Promise.race([
    (async () => {
      await page.bringToFront();
      await page.screenshot({ path: file });
    })(),
    delay(10000, undefined, { signal: timeout.signal }).then(() => {
      throw new Error('화면 저장 시간 초과');
    }),
  ]).finally(() => timeout.abort());
  console.log(`화면 저장: ${file}`);
}

/** 끝난 시점에 열려 있는 탭에서 모듈 중단 대화상자를 찾는다. */
async function findErrorDialogs() {
  for (const page of pages) {
    if (page.isClosed()) continue;
    const found = await Promise.race([
      page
        .evaluate(
          (text) => document.body?.textContent.includes(text),
          ERROR_DIALOG_TEXT,
        )
        .catch(() => false),
      delay(2000, false),
    ]);
    if (found) errors.push(`"${ERROR_DIALOG_TEXT}" 대화상자: ${page.url()}`);
  }
}

/** Firefox의 감시자가 막은 요청을 합친다. 페이지 요청은 양쪽에 잡히므로 큰 쪽만 남긴다. */
async function mergeExtensionBlocked() {
  if (!readExtensionBlocked) return;
  try {
    if (!browser?.connected) throw new Error('브라우저가 이미 닫혔습니다.');
    const counts = await Promise.race([
      readExtensionBlocked(),
      delay(3000).then(() => {
        throw new Error('시간 초과');
      }),
    ]);
    Object.entries(counts).forEach(([key, count]) => {
      blocked.set(key, Math.max(blocked.get(key) ?? 0, count));
    });
  } catch (error) {
    console.error(
      `확장 프로그램의 차단 목록을 읽지 못했습니다: ${error.message}`,
    );
  }
}

/** 요약을 출력하고 브라우저를 닫은 뒤 종료한다. 어느 경로로 끝나든 여기를 거친다. */
async function finish(code, message) {
  if (finishing) return;
  finishing = true;
  // puppeteer가 브라우저를 강제 종료한 다음에 지우도록 종료 처리의 맨 뒤에 등록한다.
  if (firefoxProfile) {
    process.on('exit', () => removeFirefoxProfile(firefoxProfile));
  }
  // 닫기가 멈춰도 프로세스는 끝낸다. 종료 시 puppeteer가 띄운 브라우저를 강제 종료한다.
  setTimeout(() => process.exit(code || 1), 25000).unref();

  if (message) console.error(`\n${message}`);
  let exitCode = code;
  if (browser?.connected) {
    if (exitCode !== 130) await findErrorDialogs();
    if (errors.length > 0) exitCode ||= 1;
    if (exitCode && exitCode !== 130 && lastPage && !lastPage.isClosed()) {
      await capture(lastPage, 'failure').catch((e) => console.error(e.message));
    }
  }
  if (errors.length > 0) {
    exitCode ||= 1;
    console.log(`\n예외 ${errors.length}건`);
    [...new Set(errors)].forEach((error) => console.log(`- ${error}`));
  }
  await mergeExtensionBlocked();
  if (blocked.size > 0) {
    console.log('\n차단한 요청');
    blocked.forEach((count, key) => console.log(`- ${key} (${count}회)`));
  }
  if (skippedMessages > 0) {
    console.log(`\n사이트 메시지 ${skippedMessages}건 제외`);
  }
  console.log(`\n종료 코드 ${exitCode}`);

  // puppeteer가 브라우저를 강제 종료하고 임시 프로필을 지울 시간을 준다.
  await Promise.race([browser?.close().catch(() => {}), delay(10000)]);
  process.exit(exitCode);
}

/** 사이트가 접근을 거부하면 재시도하지 않고 전체를 멈춘다. */
function stopBySite(reason) {
  stopReason ??= `사이트가 접근을 거부해 중단합니다(${reason}). 다시 시도하지 말고 상황을 확인하세요.`;
  finish(2, stopReason);
}

function assertRunning() {
  if (stopReason) throw new Error(stopReason);
}

/**
 * 요청 규칙. 'other'는 대상 사이트가 아니고, 'forbidden'은 보내면 안 되는 요청이다.
 * Firefox의 감시자에도 소스를 그대로 넣으므로 바깥 변수를 참조하면 안 된다.
 */
function classifyRequest(rules, hostname, pathname, method) {
  const onSite = hostname === rules.host || hostname.endsWith(`.${rules.host}`);
  if (!onSite || pathname.startsWith(rules.passPath)) return 'other';
  const forbidden =
    !rules.safeMethods.includes(method) ||
    new RegExp(rules.statePath, 'i').test(pathname);
  return forbidden ? 'forbidden' : 'allowed';
}

/** 요청을 보내도 되는지 정한다. 문서 요청은 1초 간격이 되도록 기다린다. */
async function allowRequest({ url, method, resourceType }) {
  const kind = classifyRequest(RULES, url.hostname, url.pathname, method);
  if (kind === 'other') return true;
  if (stopReason || kind === 'forbidden') {
    const key = `${method} ${url.host}${url.pathname}`;
    blocked.set(key, (blocked.get(key) ?? 0) + 1);
    return false;
  }
  if (resourceType === 'Document') {
    const at = Math.max(Date.now(), nextNavigation);
    nextNavigation = at + 1000;
    await delay(at - Date.now());
  }
  return true;
}

/** 응답을 받아도 되는지 정한다. 사이트가 접근을 거부했으면 전체를 멈춘다. */
function allowResponse({ url, resourceType, status, mitigated }) {
  if (classifyRequest(RULES, url.hostname, url.pathname, 'GET') === 'other') {
    return true;
  }
  const refused =
    status === 429 ||
    ([403, 503].includes(status) &&
      ['Document', 'XHR', 'Fetch'].includes(resourceType));
  if (!mitigated && !refused) return true;
  stopBySite(`${status} ${url.host}${url.pathname}`);
  return false;
}

/** Fetch 도메인이 멈춘 요청이나 응답을 처리한다. */
async function handlePaused(session, event) {
  const { requestId, request, resourceType } = event;
  const info = {
    url: new URL(request.url),
    method: request.method,
    resourceType,
  };
  const status = event.responseStatusCode;
  let allowed = true;
  // 응답 단계
  if (status !== undefined || event.responseErrorReason) {
    allowed = allowResponse({
      ...info,
      status,
      mitigated: event.responseHeaders?.some(
        (h) => h.name.toLowerCase() === 'cf-mitigated',
      ),
    });
  } else {
    allowed = await allowRequest(info);
  }
  if (allowed) {
    await session.send('Fetch.continueRequest', { requestId });
  } else {
    await session.send('Fetch.failRequest', {
      requestId,
      errorReason: 'BlockedByClient',
    });
  }
}

/**
 * Chrome 전체의 arca.live 요청을 가로챈다. 팝업, 워커, 서비스 워커의 요청도 포함된다.
 * 확장 프로그램의 요청은 잡지 못하므로 guardChromeExtensions가 따로 건다.
 */
async function guardChrome() {
  const session = await browser.target().createCDPSession();
  // 탭이 닫혀 이미 사라진 요청은 무시한다. 처리하지 못한 요청은 멈춘 채로 남는다.
  session.on('Fetch.requestPaused', (event) =>
    handlePaused(session, event).catch(() => {}),
  );
  await session.send('Fetch.enable', { patterns: CHROME_PATTERNS });
}

/** Chrome의 페이지 예외를 모은다. Firefox는 watchFirefoxLogs가 모은다. */
function watchChromeErrors(page) {
  page.on('pageerror', (error) => {
    errors.push(`[pageerror] ${error?.stack ?? error}`);
  });
  page.on('console', (message) => {
    // React 오류 경계가 잡은 예외는 console.error에 Error 객체로 남는다.
    if (message.type() !== 'error') return;
    const error = message
      .args()
      .map((arg) => arg.remoteObject())
      .find((object) => object.subtype === 'error');
    if (error) errors.push(`[console.error] ${error.description}`);
  });
}

function watchPage(page) {
  if (pages.includes(page)) return;
  pages.push(page);
  if (browserName === 'chrome') watchChromeErrors(page);
  // dev 모듈을 받지 못하면 앱이 뜨지 않으므로 바로 알린다.
  page.on('response', (response) => {
    const url = new URL(response.url());
    if (url.origin === devOrigin && response.status() >= 400) {
      console.log(`dev 서버 응답 ${response.status()}: ${url.pathname}`);
    }
  });
  page.on('dialog', (dialog) => {
    console.log(`대화상자를 닫음: ${dialog.message()}`);
    dialog.dismiss().catch(() => {});
  });
}

async function waitForApp(page, response) {
  const title = await page.title();
  const challenged =
    /just a moment|잠시만 기다/i.test(title) ||
    (await page.$(
      '#challenge-form, #challenge-running, #challenge-error-text',
    ));
  if (challenged) stopBySite('Cloudflare 확인 화면');
  assertRunning();
  if (response && !response.ok() && response.status() !== 304) {
    console.log(`응답 ${response.status()}: ${response.url()}`);
  }
  await page
    .waitForSelector(APP_SELECTOR, { timeout: APP_TIMEOUT })
    .catch((error) => {
      const hint = tampermonkeyMode
        ? 'Tampermonkey와 설치한 스크립트가 켜져 있는지 확인하세요.'
        : 'dev 서버의 출력을 확인하세요. 서버를 막 켰다면 의존성 최적화 때문일 수 있으니 한 번 더 실행해 보세요.';
      throw new Error(`앱이 뜨지 않았습니다. ${hint}`, { cause: error });
    });
}

/** 실행 중인 설치본이 방금 설치한 버전인지 확인한다. */
async function checkRunningInstance(page, print) {
  const running = await page.evaluate(() => {
    const root = document.documentElement;
    const list = JSON.parse(root.getAttribute('data-ar-instances') ?? '[]');
    return list.find((i) => i.id === root.getAttribute('data-ar-running'));
  });
  if (!running) throw new Error('실행 중인 설치본을 알 수 없습니다.');
  if (print) {
    console.log(`실행 중인 설치본: ${running.kind} ${running.version}`);
  }
  if (!installed.some((file) => file.version === running.version)) {
    throw new Error(
      `설치하지 않은 버전이 실행 중입니다: ${running.kind} ${running.version}. 전용 프로필의 Tampermonkey에서 다른 설치본을 끄세요.`,
    );
  }
}

/** 확인용 게시물의 경로. 적지 않은 값은 읽을 때만 오류를 낸다. */
function createArticles() {
  const articles = {};
  for (const name of ['comment', 'media', 'text', 'special']) {
    const key = `INSPECT_ARTICLE_${name.toUpperCase()}`;
    Object.defineProperty(articles, name, {
      enumerable: true,
      get() {
        const value = process.env[key];
        if (value) return value;
        throw new Error(
          `tools/inspect/.env에 ${key}=/b/채널/번호 형식으로 적으세요.`,
        );
      },
    });
  }
  return articles;
}

function createHelpers({ source, connect } = {}) {
  // 전용 프로필에는 이전 실행의 GM 저장값이 남아 있어 첫 open에서 비운다.
  let clearStorage = loginMode;
  // 이후의 open이 확인 중에 바뀐 값을 덮어쓰지 않게 첫 open에서만 넣는다.
  let defaultStorage = tampermonkeyMode ? {} : DEFAULT_STORAGE;
  let loginChecked = false;
  let instancePrinted = false;

  const assertInjected = (name) => {
    if (!tampermonkeyMode) return;
    throw new Error(
      `--tampermonkey에서는 ${name}를 지원하지 않습니다. GM 저장값이 Tampermonkey 안에 있어 도구가 읽거나 넣을 수 없습니다.`,
    );
  };

  const open = async (pagePath, { storage } = {}) => {
    assertRunning();
    if (storage) assertInjected('open의 storage');
    const url = new URL(pagePath, ORIGIN);
    if (url.origin !== ORIGIN)
      throw new Error(`arca.live만 열 수 있습니다: ${url}`);

    const page = await browser.newPage();
    watchPage(page);
    lastPage = page;
    page.setDefaultTimeout(15000);

    // 저장 초깃값은 유저스크립트보다 먼저 등록하고 첫 로드 뒤에 해제한다.
    let seed;
    const clear = clearStorage;
    clearStorage = false;
    const entries = Object.entries({ ...defaultStorage, ...storage });
    defaultStorage = {};
    if (entries.length > 0 || clear) {
      seed = await page.evaluateOnNewDocument(
        (prefix, shouldClear, items) => {
          if (window.top !== window) return;
          if (window.location.hostname !== 'arca.live') return;
          if (shouldClear) {
            Object.keys(localStorage)
              .filter((key) => key.startsWith(prefix))
              .forEach((key) => localStorage.removeItem(key));
          }
          items.forEach(([key, value]) => {
            localStorage.setItem(prefix + key, value);
          });
        },
        STORAGE_PREFIX,
        clear,
        entries.map(([k, v]) => [k, JSON.stringify(v)]),
      );
    }
    if (source) {
      const relay = createRelay({ connect, allowRequest, allowResponse });
      await page.exposeFunction(RELAY_NAME, relay);
      page.on('close', relay.abortAll);
      await page.evaluateOnNewDocument(source);
    }

    const response = await page
      .goto(url.href, {
        waitUntil: 'domcontentloaded',
        timeout: APP_TIMEOUT,
      })
      .catch((error) => {
        throw browserName === 'firefox' ? explainFirefoxError(error) : error;
      });
    if (seed) await page.removeScriptToEvaluateOnNewDocument(seed.identifier);
    await waitForApp(page, response);
    if (loginMode && !loginChecked) {
      if (!(await page.$(LOGGED_IN_SELECTOR))) {
        const message = `전용 프로필이 로그인 상태가 아닙니다. 로그인한 뒤 다시 실행하세요: node tools/inspect/setup.js${browserName === 'firefox' ? ' --firefox' : ''}`;
        // 확인 스크립트가 오류를 잡아도 로그인 없이 계속하지 않는다.
        stopReason = message;
        finish(1, message);
        throw new Error(message);
      }
      loginChecked = true;
    }
    if (tampermonkeyMode) {
      await checkRunningInstance(page, !instancePrinted);
      instancePrinted = true;
    }
    return page;
  };

  const reload = async (page) => {
    assertRunning();
    lastPage = page;
    const response = await page.reload({
      waitUntil: 'domcontentloaded',
      timeout: APP_TIMEOUT,
    });
    await waitForApp(page, response);
  };

  const readStorage = async (page, key) => {
    assertInjected('readStorage');
    const value = await page.evaluate(
      (fullKey) => localStorage.getItem(fullKey),
      STORAGE_PREFIX + key,
    );
    return value === null ? undefined : JSON.parse(value);
  };

  const openConfig = async (page, { group, menu } = {}) => {
    lastPage = page;
    await page.bringToFront();
    await page.locator(APP_SELECTOR).click();
    await page.waitForSelector('[role="dialog"] ::-p-text(Arca Refresher)');
    for (const name of [group, menu]) {
      if (!name) continue;
      await page
        .locator(`[role="dialog"] [role="button"] ::-p-text(${name})`)
        .click();
    }
  };

  const fill = async (page, selector, text) => {
    lastPage = page;
    await page.bringToFront();
    const input = await page.waitForSelector(selector, { visible: true });
    await input.focus();
    await input.evaluate((element) => element.select());
    // 실제 키 입력으로 지워야 React 상태도 함께 비워진다.
    await page.keyboard.press('Backspace');
    if (text) await page.keyboard.type(text);
    const value = await input.evaluate((element) => element.value);
    if (value !== text) {
      throw new Error(
        `입력값이 다릅니다(${selector}): "${text}"를 넣었지만 "${value}"입니다.`,
      );
    }
  };

  const shot = async (page, name) => {
    lastPage = page;
    await capture(page, name);
  };

  const log = (...args) => console.log(...args);

  return {
    open,
    reload,
    readStorage,
    openConfig,
    fill,
    shot,
    log,
    browserName,
    articles: createArticles(),
  };
}

async function loadPuppeteer(dedicated) {
  let puppeteer;
  try {
    ({ default: puppeteer } = await import('puppeteer'));
  } catch (error) {
    if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error;
    fail(
      'puppeteer가 없습니다. 먼저 실행하세요: pnpm --dir tools/inspect install',
    );
  }
  // 전용 프로필은 PC에 설치된 브라우저로 쓴다.
  if (browserName === 'firefox' || dedicated) return puppeteer;
  // pnpm-workspace.yaml에서 설치 스크립트를 막아 두었으므로 Chrome은 여기서 받는다.
  if (!fs.existsSync(await puppeteer.executablePath())) {
    console.log('Chrome을 받습니다.');
    const installer = path.join(
      path.dirname(
        fileURLToPath(import.meta.resolve('puppeteer/package.json')),
      ),
      'install.mjs',
    );
    const { status } = spawnSync(process.execPath, [installer], {
      stdio: 'inherit',
    });
    if (status !== 0 || !fs.existsSync(await puppeteer.executablePath())) {
      fail('Chrome을 받지 못했습니다.');
    }
  }
  return puppeteer;
}

/** 포트를 쓰는 dev 서버의 프로젝트 폴더. 서버가 없으면 undefined, 폴더를 알 수 없으면 null */
async function readDevRoot(origin) {
  let response;
  try {
    response = await fetch(`${origin}/__inspect/root`, {
      signal: AbortSignal.timeout(10000),
    });
  } catch (error) {
    return error.name === 'TimeoutError' ? null : undefined;
  }
  try {
    const { root } = await response.json();
    return fs.realpathSync.native(root);
  } catch {
    return null;
  }
}

/**
 * 이 도구와 같은 폴더에서 켠 dev 서버의 주소를 찾는다.
 * 3000번이 사용 중이면 Vite가 다음 포트로 옮기므로, 포트만 보면 다른 워크트리의 코드를 검수할 수 있다.
 */
async function findDevServer() {
  const servers = await Promise.all(
    Array.from({ length: DEV_PORT_COUNT }, async (_, i) => {
      const origin = `http://127.0.0.1:${DEV_PORT + i}`;
      return { origin, root: await readDevRoot(origin) };
    }),
  );
  const own = servers.find(({ root }) => root === projectRoot);
  if (own) return own.origin;

  const others = servers
    .filter(({ root }) => root !== undefined)
    .map(
      ({ origin, root }) => `\n- ${origin} ${root ?? '(폴더를 알 수 없음)'}`,
    );
  return fail(
    [
      `이 폴더의 dev 서버가 없습니다: ${projectRoot}`,
      '이 폴더에서 먼저 켜세요: pnpm exec vite --no-open',
      ...(others.length > 0 ? [`다른 서버:${others.join('')}`] : []),
    ].join('\n'),
  );
}

async function loadUserscript() {
  devOrigin = await findDevServer();
  console.log(`dev 서버: ${devOrigin}`);
  const hint = `dev 서버의 출력을 확인하세요: ${devOrigin}`;
  let code;
  try {
    const response = await fetch(
      `${devOrigin}/__vite-plugin-monkey.install.user.js`,
      { signal: AbortSignal.timeout(30000) },
    );
    code = response.ok ? await response.text() : '';
  } catch (error) {
    fail(`dev 서버에 연결할 수 없습니다(${error.message}). ${hint}`);
  }
  const version = code.match(/^\/\/ @version\s+(\S+)/m)?.[1];
  if (!code.startsWith('// ==UserScript==') || !version) {
    fail(`dev 서버의 응답이 유저스크립트가 아닙니다. ${hint}`);
  }
  const connect = [...code.matchAll(/^\/\/ @connect\s+(\S+)/gm)].map(
    (match) => match[1],
  );
  return { source: createInjectionSource(code, version), connect };
}

/** --tampermonkey로 설치할 파일. 없으면 빌드 방법을 알리고 끝낸다. */
function readInstallFiles(files) {
  const list = files
    ? files.map((file) => path.resolve(file))
    : [path.join(projectRoot, 'dist', 'ArcaRefresher.nightly.user.js')];
  return list.map((file) => {
    if (!fs.existsSync(file)) {
      fail(
        `설치할 파일이 없습니다: ${file}\n먼저 빌드하세요: pnpm run build (릴리스는 pnpm run build:release)`,
      );
    }
    const code = fs.readFileSync(file, 'utf8');
    const version = code.match(/^\/\/ @version\s+(\S+)/m)?.[1];
    if (!version) fail(`유저스크립트의 @version이 없습니다: ${file}`);
    return { path: file, code, version };
  });
}

/** 전용 프로필이 준비되지 않았으면 끝낸다. */
function checkProfile(executable) {
  const setup = `node tools/inspect/setup.js${browserName === 'firefox' ? ' --firefox' : ''}`;
  if (!executable) fail(`설치된 ${displayName}가 없습니다.`);
  if (!hasProfile(browserName)) {
    fail(
      `전용 프로필이 없습니다: ${profileDir(browserName)}\n먼저 실행하세요: ${setup}`,
    );
  }
  if (browserName === 'chrome' && chromeOpensPagesOnStartup()) {
    fail(
      `전용 프로필의 Chrome 설정 "시작 그룹"을 "새 탭 페이지 열기"로 바꾸세요: ${setup}`,
    );
  }
}

function launchOptions({ executable, monitor }) {
  const dedicated = loginMode || tampermonkeyMode;
  const common = {
    headless: false,
    defaultViewport: { width: 1280, height: 900 },
    handleSIGINT: false,
    handleSIGTERM: false,
    handleSIGHUP: false,
  };
  if (browserName === 'firefox') {
    const profile = dedicated ? profileDir(browserName) : firefoxProfile;
    return {
      ...common,
      browser: 'firefox',
      executablePath: executable,
      extraPrefsFirefox: firefoxPrefs,
      ...(profile ? { userDataDir: profile } : {}),
      // 확장 프로그램을 다루려면 시스템 접근이 필요해 전용 프로필에서만 켠다.
      ...(dedicated
        ? {
            args: ['-no-remote', '-remote-allow-system-access'],
            env: { ...process.env, MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: '1' },
          }
        : {}),
    };
  }
  return {
    ...common,
    ...(dedicated
      ? {
          executablePath: executable,
          userDataDir: profileDir(browserName),
          // 로그인한 프로필에 다른 프로그램이 붙지 못하게 디버깅 포트를 열지 않는다.
          pipe: true,
          enableExtensions: tampermonkeyMode,
        }
      : {}),
    args: [
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      ...(monitor ? [`--window-position=${monitor.x},${monitor.y}`] : []),
    ],
  };
}

/** 유저스크립트가 돌 페이지를 열기 전에 요청 차단과 확장 상태를 준비한다. */
async function prepareFirefox() {
  await guardFirefox(browser, { allowRequest, allowResponse });
  if (!loginMode && !tampermonkeyMode) return;
  readExtensionBlocked = await guardFirefoxExtensions(
    browser,
    RULES,
    classifyRequest,
  );
  const found = await setFirefoxTampermonkey(browser, tampermonkeyMode);
  if (tampermonkeyMode && !found) {
    throw new Error(
      'Tampermonkey를 켤 수 없습니다. 먼저 실행하세요: node tools/inspect/setup.js --firefox',
    );
  }
}

async function prepareChrome() {
  await guardChrome();
  if (!tampermonkeyMode) return;
  await guardChromeExtensions(browser, {
    patterns: CHROME_PATTERNS,
    onPaused: handlePaused,
    onFail: (error) => {
      stopReason ??= `확장 프로그램의 요청 차단을 달지 못해 중단합니다: ${error.message}`;
      finish(1, stopReason);
    },
  });
}

/** dev 서버의 모듈을 불러올 수 있게 이 검수 브라우저의 arca.live에만 로컬 접근을 허용한다. */
async function allowDevServerAccess() {
  if (browserName === 'firefox') {
    await browser.defaultBrowserContext().setPermission(ORIGIN, {
      permission: { name: 'loopback-network' },
      state: 'granted',
    });
    return;
  }
  const session = await browser.target().createCDPSession();
  for (const name of ['local-network-access', 'loopback-network']) {
    await session.send('Browser.setPermission', {
      permission: { name },
      setting: 'granted',
      origin: ORIGIN,
    });
  }
}

function watchBrowser() {
  browser.on('targetcreated', async (target) => {
    if (target.type() !== 'page') return;
    const page = await target.page().catch(() => null);
    if (page) watchPage(page);
  });
  if (browserName !== 'firefox') return;
  watchFirefoxLogs(browser, {
    onError: (error) => errors.push(error),
    onSkip: () => {
      skippedMessages += 1;
    },
  });
}

async function main() {
  const { values, positionals } = parseArgs({
    options: {
      firefox: { type: 'boolean', default: false },
      login: { type: 'boolean', default: false },
      tampermonkey: { type: 'boolean', default: false },
      install: { type: 'string', multiple: true },
      timeout: { type: 'string', default: '120' },
    },
    allowPositionals: true,
  });
  const seconds = Number(values.timeout);
  if (positionals.length !== 1 || !(seconds > 0)) {
    fail(
      '사용법: node tools/inspect/run.js [--firefox] [--login | --tampermonkey [--install 파일]...] [--timeout 초] <확인 스크립트>',
    );
  }
  ({ login: loginMode, tampermonkey: tampermonkeyMode } = values);
  if (loginMode && tampermonkeyMode) {
    fail('--login과 --tampermonkey는 함께 쓸 수 없습니다.');
  }
  if (values.install && !tampermonkeyMode) {
    fail('--install은 --tampermonkey와 함께 씁니다.');
  }
  const dedicated = loginMode || tampermonkeyMode;
  if (tampermonkeyMode) installed = readInstallFiles(values.install);
  const { default: check } = await import(
    pathToFileURL(path.resolve(positionals[0])).href
  );
  if (typeof check !== 'function') {
    fail('확인 스크립트는 함수를 default export해야 합니다.');
  }

  browserName = values.firefox ? 'firefox' : 'chrome';
  displayName = values.firefox ? 'Firefox' : 'Chrome';
  let executable = values.firefox ? findFirefox() : undefined;
  if (values.firefox && !executable) {
    fail('설치된 Firefox가 없습니다. 정식 버전을 설치한 뒤 다시 실행하세요.');
  }
  const envFile = fileURLToPath(new URL('.env', import.meta.url));
  if (fs.existsSync(envFile)) process.loadEnvFile(envFile);
  let monitor;
  try {
    monitor = findMonitor(process.env.INSPECT_MONITOR);
  } catch (error) {
    fail(error.message);
  }
  if (dedicated) {
    if (!values.firefox) executable = findChrome();
    checkProfile(executable);
  }
  const puppeteer = await loadPuppeteer(dedicated);
  const userscript = tampermonkeyMode ? undefined : await loadUserscript();
  fs.rmSync(outputDir, { recursive: true, force: true });

  ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK'].forEach((signal) => {
    process.on(signal, () => finish(130, '중단했습니다.'));
  });
  const onCrash = (error) =>
    finish(1, `확인 스크립트 실패: ${error?.stack ?? error}`);
  process.on('uncaughtException', onCrash);
  process.on('unhandledRejection', onCrash);
  setTimeout(
    () => finish(1, `전체 시간 제한 ${seconds}초를 넘었습니다.`),
    seconds * 1000,
  );

  if (dedicated) {
    try {
      lockProfile(browserName);
    } catch (error) {
      fail(error.message);
    }
    if (values.firefox && monitor) {
      setWindowPosition(profileDir(browserName), monitor);
    }
  } else if (values.firefox && monitor) {
    firefoxProfile = createFirefoxProfile(monitor);
  }
  browser = await puppeteer.launch(launchOptions({ executable, monitor }));
  // 시작하는 도중에 중단된 경우
  if (finishing) return;
  browser.on('disconnected', () =>
    finish(1, `${displayName} 창이 닫혔습니다.`),
  );

  // 차단을 달지 못하면 여기서 오류로 끝난다.
  if (browserName === 'firefox') await prepareFirefox();
  else await prepareChrome();
  if (tampermonkeyMode) {
    // 설치 페이지의 오류는 검수 대상이 아니므로 설치한 뒤에 모은다.
    await installUserscripts(browser, browserName, installed);
  } else {
    await allowDevServerAccess();
  }
  watchBrowser();

  await check(createHelpers(userscript));
  await finish(0);
}

main().catch((error) =>
  finish(1, `확인 스크립트 실패: ${error?.stack ?? error}`),
);

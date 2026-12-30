/**
 * run.js --firefox와 setup.js --firefox에서 쓰는 부분. WebDriver BiDi로 설치된 Firefox를 다룬다.
 * 요청을 막을지는 run.js가 정하고, 여기서는 요청을 받아 돌려주기만 한다.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/** 설치된 정식 버전의 실행 파일. 없으면 undefined */
export function findFirefox() {
  const windows = [
    process.env.ProgramFiles,
    process.env['ProgramFiles(x86)'],
    process.env.LOCALAPPDATA,
  ]
    .filter(Boolean)
    .map((dir) => path.join(dir, 'Mozilla Firefox', 'firefox.exe'));
  const mac = ['/', os.homedir()].map((dir) =>
    path.join(dir, 'Applications/Firefox.app/Contents/MacOS/firefox'),
  );
  const linux = [
    '/usr/bin/firefox',
    '/usr/local/bin/firefox',
    '/usr/lib/firefox/firefox',
    '/opt/firefox/firefox',
    '/snap/bin/firefox',
  ];
  const candidates = { win32: windows, darwin: mac }[process.platform] ?? linux;
  return candidates.find((file) => fs.existsSync(file));
}

export const firefoxPrefs = {
  // 새 프로필에서 뜨는 작업 표시줄 고정, 기본 브라우저 변경 알림을 끈다.
  'browser.bypassAutoTriggerActions': true,
  // 서비스 워커의 요청은 가로챌 수 없어 등록을 막는다.
  'dom.serviceWorkers.enabled': false,
  // AdGuard 같은 HTTPS 필터는 PC에 등록한 인증서로 페이지를 고친다. 그 인증서를 믿지 않아야
  // 필터가 넣은 (설치본 유저스크립트 등) 내용을 검수하거나 그 설정을 바꾸는 일이 없다.
  'security.enterprise_roots.enabled': false,
};

/** HTTPS 필터가 끼어들어 생긴 인증서 오류면 안내 오류로 바꾼다. */
export function explainFirefoxError(error) {
  if (!error.message.includes('SEC_ERROR_UNKNOWN_ISSUER')) return error;
  return new Error(
    'AdGuard나 백신 같은 HTTPS 필터가 Firefox의 연결을 가로채고 있어 검수할 수 없습니다. 필터 프로그램에서 Firefox를 제외한 뒤 다시 실행하세요.',
    { cause: error },
  );
}

/**
 * 프로필의 창이 처음부터 지정한 위치에 뜨게 한다.
 * Firefox에는 위치를 정하는 실행 인자가 없어, 지난 창 위치를 기억하는 파일을 미리 고친다.
 */
export function setWindowPosition(dir, { x, y }) {
  const file = path.join(dir, 'xulstore.json');
  const store = fs.existsSync(file)
    ? JSON.parse(fs.readFileSync(file, 'utf8'))
    : {};
  const browserWindow = (store['chrome://browser/content/browser.xhtml'] ??=
    {});
  browserWindow['main-window'] = {
    ...browserWindow['main-window'],
    screenX: String(x),
    screenY: String(y),
  };
  fs.writeFileSync(file, JSON.stringify(store));
}

/**
 * 창이 처음부터 지정한 위치에 뜨는 임시 프로필을 만들고 경로를 돌려준다.
 * puppeteer는 직접 넘긴 프로필을 지우지 않으므로 removeFirefoxProfile로 지운다.
 */
export function createFirefoxProfile(monitor) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arca-inspect-firefox-'));
  setWindowPosition(dir, monitor);
  return dir;
}

/**
 * 브라우저 내부(chrome) 문맥에서 실행하고 원시값 결과를 돌려준다.
 * 시스템 접근을 허용해 띄운 Firefox에서만 된다.
 */
export async function evaluateInChrome(browser, expression) {
  const { connection } = browser;
  const tree = await connection.send('browsingContext.getTree', {
    'moz:scope': 'chrome',
  });
  const { result } = await connection.send('script.evaluate', {
    expression,
    target: { context: tree.result.contexts[0].context },
    awaitPromise: true,
  });
  if (result.type === 'exception') {
    throw new Error(result.exceptionDetails.text);
  }
  return result.result.value;
}

/** 브라우저가 막 끝나 파일이 아직 잠겨 있을 수 있어 잠시 재시도한다. */
export function removeFirefoxProfile(dir) {
  try {
    fs.rmSync(dir, {
      recursive: true,
      force: true,
      maxRetries: 10,
      retryDelay: 100,
    });
  } catch (error) {
    console.error(`임시 프로필을 지우지 못했습니다: ${error.message}`);
  }
}

const RESOURCE_TYPES = { fetch: 'Fetch', xmlhttprequest: 'XHR' };

/** 모든 탭과 워커의 요청을 가로챈다. BiDi 주소 패턴은 하위 도메인을 지정할 수 없다. */
export async function guardFirefox(browser, { allowRequest, allowResponse }) {
  const { connection } = browser;
  const resolve = async (event, isResponse) => {
    if (!event.isBlocked) return;
    const { request, url, method, initiatorType } = event.request;
    const info = {
      url: new URL(url),
      method,
      resourceType: event.navigation
        ? 'Document'
        : (RESOURCE_TYPES[initiatorType] ?? 'Other'),
    };
    let allowed;
    if (isResponse) {
      allowed = allowResponse({
        ...info,
        status: event.response.status,
        mitigated: event.response.headers.some(
          (h) => h.name.toLowerCase() === 'cf-mitigated',
        ),
      });
    } else {
      allowed = await allowRequest(info);
    }
    let command = 'network.failRequest';
    if (allowed) {
      command = isResponse
        ? 'network.continueResponse'
        : 'network.continueRequest';
    }
    await connection.send(command, { request });
  };

  // 탭이 닫혀 이미 사라진 요청은 무시한다. 처리하지 못한 요청은 멈춘 채로 남는다.
  connection.on('network.beforeRequestSent', (event) =>
    resolve(event, false).catch(() => {}),
  );
  connection.on('network.responseStarted', (event) =>
    resolve(event, true).catch(() => {}),
  );
  await connection.send('network.addIntercept', {
    phases: ['beforeRequestSent', 'responseStarted'],
  });
}

/**
 * Firefox는 CORS, 무결성, CSP 같은 브라우저 메시지도 스크립트 오류로 알린다.
 * 실제 예외는 호출 스택이 있거나(실행 중 예외), 문구가 오류 종류 이름으로 시작한다
 * (구문 오류, 처리하지 않은 Promise 거부). 둘 다 화면 언어와 무관하다.
 */
const EXCEPTION_TEXT = /^(uncaught exception: |\w*(Error|Exception)(:|$))/;

/**
 * 페이지의 예외와 console.error에 실린 Error를 onError에, 제외한 것은 onSkip에 알린다.
 * iframe(광고 등)에서 난 것은 제외한다. 유저스크립트는 최상위 창에서만 돈다.
 */
export function watchFirefoxLogs(browser, { onError, onSkip }) {
  const frames = new Set();
  browser.connection.on('browsingContext.contextCreated', (context) => {
    if (context.parent) frames.add(context.context);
  });
  browser.connection.on('log.entryAdded', (entry) => {
    if (entry.level !== 'error') return;
    const isScript = entry.type === 'javascript';
    if (!isScript && !entry.args?.some((arg) => arg.type === 'error')) return;
    const stack = entry.stackTrace?.callFrames ?? [];
    if (
      frames.has(entry.source.context) ||
      (isScript && stack.length === 0 && !EXCEPTION_TEXT.test(entry.text))
    ) {
      onSkip();
      return;
    }
    const lines = stack.map(
      (f) =>
        `    at ${f.functionName || '<anonymous>'} (${f.url}:${f.lineNumber + 1}:${f.columnNumber + 1})`,
    );
    const label = isScript ? '[pageerror]' : '[console.error]';
    onError([`${label} ${entry.text}`, ...lines].join('\n'));
  });
}

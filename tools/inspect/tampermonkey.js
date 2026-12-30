/**
 * 전용 프로필의 확장 프로그램을 다루는 부분. 요청 차단과 Tampermonkey 설치.
 * 무엇을 막을지는 run.js가 정하고, 여기서는 받은 규칙을 적용한다.
 */
/* global chrome, Ci, Cr, Services -- 확장 프로그램과 Firefox 내부 문맥에 넣는 코드에서 쓴다. */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

import { evaluateInChrome } from './firefox.js';
import { profileDir } from './profile.js';

export const TAMPERMONKEY = {
  chrome: {
    id: 'dhdgffkkebhmkfjojejmpbldmpobfkfo',
    store:
      'https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo',
  },
  firefox: {
    id: 'firefox@tampermonkey.net',
    store: 'https://addons.mozilla.org/firefox/addon/tampermonkey/',
  },
};

const SETUP_HINT = {
  chrome: 'node tools/inspect/setup.js',
  firefox: 'node tools/inspect/setup.js --firefox',
};

/**
 * 확장 프로그램의 서비스 워커와 오프스크린 문서의 요청을 가로챈다.
 * 브라우저 전체의 Fetch.enable은 이 요청을 잡지 못해 대상마다 따로 건다.
 * 새로 뜨는 대상은 차단을 단 뒤에 실행을 시작한다.
 */
export async function guardChromeExtensions(
  browser,
  { patterns, onPaused, onFail },
) {
  const session = await browser.target().createCDPSession();
  const connection = session.connection();

  const attach = async (sessionId, { url }) => {
    const child = connection.session(sessionId);
    if (!child) return;
    // 웹의 워커는 브라우저 전체 가로채기가 맡는다. 주소를 아직 모르면 확장으로 본다.
    if (url === '' || url.startsWith('chrome-extension://')) {
      child.on('Fetch.requestPaused', (event) =>
        onPaused(child, event).catch(() => {}),
      );
      try {
        await child.send('Fetch.enable', { patterns });
      } catch (error) {
        // 그 사이에 사라진 대상은 요청을 보내지 못한다.
        if (connection.session(sessionId) !== child) return;
        // 차단을 달지 못한 대상은 실행을 시작시키지 않는다.
        throw new Error(`${url}: ${error.message}`, { cause: error });
      }
    }
    await child.send('Runtime.runIfWaitingForDebugger').catch(() => {});
  };

  const initial = [];
  let ready = false;
  session.on('Target.attachedToTarget', ({ sessionId, targetInfo }) => {
    const attached = attach(sessionId, targetInfo);
    if (ready) attached.catch(onFail);
    else {
      initial.push(attached);
      // 아래에서 한꺼번에 확인하기 전에 처리되지 않은 거부가 되지 않게 한다.
      attached.catch(() => {});
    }
  });
  await session.send('Target.setAutoAttach', {
    autoAttach: true,
    waitForDebuggerOnStart: true,
    flatten: true,
    filter: [
      { type: 'browser', exclude: true },
      { type: 'tab', exclude: true },
      { type: 'page', exclude: true },
      {},
    ],
  });
  ready = true;
  await Promise.all(initial);
}

// 소스를 그대로 브라우저 내부 문맥에 넣으므로 바깥 변수를 참조하면 안 된다.
function observeRequests(rules, classify) {
  const counts = {};
  const observer = {
    observe(subject) {
      const channel = subject.QueryInterface(Ci.nsIHttpChannel);
      const { host, hostPort, filePath } = channel.URI;
      const method = channel.requestMethod;
      if (classify(rules, host, filePath, method) !== 'forbidden') return;
      const key = `${method} ${hostPort}${filePath}`;
      counts[key] = (counts[key] ?? 0) + 1;
      channel.cancel(Cr.NS_ERROR_ABORT);
    },
  };
  Services.obs.addObserver(observer, 'http-on-modify-request');
  globalThis.arcaInspectBlocked = counts;
}

/**
 * Firefox의 모든 요청을 지켜보다가 막을 요청을 취소한다. BiDi intercept는 확장의 요청을 잡지 못한다.
 * 막은 횟수를 { '메서드 주소': 횟수 }로 읽는 함수를 돌려준다.
 */
export async function guardFirefoxExtensions(browser, rules, classify) {
  await evaluateInChrome(
    browser,
    `(${observeRequests})(${JSON.stringify(rules)}, ${classify}); undefined`,
  );
  return async () =>
    JSON.parse(
      await evaluateInChrome(browser, 'JSON.stringify(arcaInspectBlocked)'),
    );
}

/** Firefox의 Tampermonkey를 켜거나 끈다. 설치돼 있지 않으면 false */
export async function setFirefoxTampermonkey(browser, enabled) {
  return evaluateInChrome(
    browser,
    `(async () => {
      const { AddonManager } = ChromeUtils.importESModule(
        'resource://gre/modules/AddonManager.sys.mjs',
      );
      const addon = await AddonManager.getAddonByID('${TAMPERMONKEY.firefox.id}');
      if (!addon) return false;
      await addon.${enabled ? 'enable' : 'disable'}();
      return addon.isActive === ${enabled};
    })()`,
  );
}

/** Chrome의 Tampermonkey가 설치돼 있고 사용자 스크립트를 실행할 수 있는지 확인한다. */
async function checkChromeTampermonkey(browser) {
  const { id } = TAMPERMONKEY.chrome;
  const installed = fs.existsSync(
    path.join(profileDir('chrome'), 'Default', 'Extensions', id),
  );
  if (!installed) {
    throw new Error(
      `전용 프로필에 Tampermonkey가 없습니다. 먼저 실행하세요: ${SETUP_HINT.chrome}`,
    );
  }
  const prefix = `chrome-extension://${id}/`;
  // 서비스 워커가 잠들어 있으면 대상에 없으므로 확장 페이지를 열어 깨운다.
  const page = await browser.newPage();
  try {
    await page.goto(`${prefix}options.html`);
    const target = await browser.waitForTarget(
      (t) => t.type() === 'service_worker' && t.url().startsWith(prefix),
      { timeout: 15000 },
    );
    const worker = await target.worker();
    await worker.evaluate(() => chrome.userScripts.getScripts());
  } catch (error) {
    throw new Error(
      `Tampermonkey를 쓸 수 없습니다(${error.message}). 확장이 켜져 있고 "사용자 스크립트 허용"이 켜져 있어야 합니다. ${SETUP_HINT.chrome}`,
      { cause: error },
    );
  } finally {
    await page.close();
  }
}

/** 설치 페이지면 설치, 업데이트, 재설치 버튼(취소가 아닌 것)을 누른다. */
function clickInstallButton() {
  if (!/^(chrome|moz)-extension:\/\/[^/]+\/ask\.html/.test(location.href)) {
    return false;
  }
  const button = [...document.querySelectorAll('input.button.install')].find(
    (element) => !['취소', 'Cancel'].includes(element.value),
  );
  button?.click();
  return Boolean(button);
}

async function installOne(browser, url) {
  // Chrome은 서비스 워커가 잠들어 있으면 첫 탐색을 가로채지 못할 때가 있어 다시 연다.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const opener = await browser.newPage();
    try {
      // Tampermonkey가 가로채면 탐색이 중단된다.
      await opener.goto(url, { timeout: 5000 }).catch(() => {});
      for (let i = 0; i < 25; i += 1) {
        for (const page of await browser.pages()) {
          // 설치 탭은 열리는 동안 문맥이 바뀌어 실패할 수 있다.
          if (await page.evaluate(clickInstallButton).catch(() => false)) {
            // 저장이 끝나면 Tampermonkey가 설치 탭을 닫는다.
            await delay(2000);
            return;
          }
        }
        await delay(200);
      }
    } finally {
      if (!opener.isClosed()) await opener.close().catch(() => {});
    }
  }
  throw new Error(
    'Tampermonkey의 설치 페이지에서 설치 버튼을 누르지 못했습니다.',
  );
}

/** 파일들을 로컬 서버로 내주고 Tampermonkey에 설치한다. */
export async function installUserscripts(browser, browserName, files) {
  if (browserName === 'chrome') await checkChromeTampermonkey(browser);

  const server = http.createServer((request, response) => {
    const file = files[Number(request.url.match(/^\/(\d+)\.user\.js$/)?.[1])];
    if (!file) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, {
      'content-type': 'text/javascript; charset=utf-8',
      'cache-control': 'no-store',
    });
    response.end(file.code);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const { port } = server.address();
    for (const [index, file] of files.entries()) {
      await installOne(browser, `http://127.0.0.1:${port}/${index}.user.js`);
      console.log(`설치: ${file.path} (${file.version})`);
    }
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

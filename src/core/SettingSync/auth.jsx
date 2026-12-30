import { request } from 'func/http';
import {
  SYNC_AUTH_KEY,
  clearLocal,
  readLocal,
  writeLocal,
} from 'store/sync/localData';

import { CLIENT_ID, CLIENT_SECRET } from './client';
import SyncError from './errors';
import {
  REQUEST_TIMEOUT,
  abortable,
  parseJson,
  sleep,
  throwIfAborted,
} from './net';

const DEVICE_CODE_URL = 'https://oauth2.googleapis.com/device/code';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
// 이 앱이 만든 파일에만 접근한다. drive.appdata는 문서와 달리 기기 코드 로그인에서 거부된다.
const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const DEVICE_GRANT = 'urn:ietf:params:oauth:grant-type:device_code';
// 만료가 이만큼 남으면 미리 갱신한다.
const EXPIRY_MARGIN = 60 * 1000;

// 로그인을 새로 시작하거나 연결을 해제하면 올려서 이전 로그인을 버린다.
let loginAttempt = 0;
// 진행 중인 갱신: { refreshToken, promise }
let refreshing = null;

export function isConfigured() {
  return Boolean(CLIENT_ID && CLIENT_SECRET);
}

function readAuth() {
  const auth = readLocal(SYNC_AUTH_KEY);
  if (!CLIENT_ID || auth?.clientId !== CLIENT_ID) return null;
  return auth.refreshToken ? auth : null;
}

export function isLinked() {
  return readAuth() !== null;
}

// POST 본문으로만 값을 보낸다. 실패는 network 또는 aborted로 알리고 원인은 담지 않는다.
async function postForm(url, params, { signal, timeout = REQUEST_TIMEOUT }) {
  let response;
  try {
    response = await request(url, {
      method: 'POST',
      timeout,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      data: new URLSearchParams(params).toString(),
      signal,
    });
  } catch {
    throwIfAborted(signal);
    throw new SyncError('network');
  }

  const { status } = response;
  if (!status) throw new SyncError('network');
  return { status, body: parseJson(response.responseText) };
}

function toError({ status, body }) {
  if (status === 429 || body?.error_code === 'rate_limit_exceeded') {
    return new SyncError('rateLimited');
  }
  if (status >= 200 && status < 300) return new SyncError('invalidData');
  return new SyncError('http');
}

function toExpiresAt(expiresIn) {
  return Date.now() + (Number(expiresIn) || 0) * 1000;
}

async function pollToken({ deviceCode, interval, expiresAt, attempt, signal }) {
  const check = () => {
    throwIfAborted(signal);
    if (attempt !== loginAttempt) throw new SyncError('aborted');
    if (Date.now() >= expiresAt) throw new SyncError('expired');
  };
  let wait = interval;

  for (;;) {
    check();
    await sleep(Math.min(wait, expiresAt - Date.now()), signal);
    check();

    let result;
    try {
      result = await postForm(
        TOKEN_URL,
        {
          client_id: CLIENT_ID,
          client_secret: CLIENT_SECRET,
          device_code: deviceCode,
          grant_type: DEVICE_GRANT,
        },
        {
          signal,
          timeout: Math.min(REQUEST_TIMEOUT, expiresAt - Date.now()),
        },
      );
    } catch (error) {
      if (error.code !== 'network') throw error;
      continue;
    }
    // 취소했거나 만료된 뒤에 온 응답은 저장하지 않는다.
    check();

    const { status, body } = result;
    if (status === 200 && body?.access_token && body.refresh_token) {
      if (!String(body.scope).split(' ').includes(SCOPE)) {
        throw new SyncError('denied');
      }
      writeLocal(SYNC_AUTH_KEY, {
        clientId: CLIENT_ID,
        refreshToken: body.refresh_token,
        accessToken: body.access_token,
        expiresAt: toExpiresAt(body.expires_in),
      });
      return;
    }

    const code = body?.error;
    if (code === 'access_denied') throw new SyncError('denied');
    if (code === 'expired_token') throw new SyncError('expired');
    if (code === 'slow_down') {
      wait += 5000;
    } else if (
      code !== 'authorization_pending' &&
      status !== 429 &&
      status < 500
    ) {
      throw toError(result);
    }
  }
}

/**
 * 기기 코드 로그인을 시작한다.
 * 사용자 코드와 주소를 먼저 돌려주고, done은 연결이 저장되면 이행한다.
 */
export async function startLogin({ signal } = {}) {
  if (!isConfigured()) throw new SyncError('notConfigured');
  throwIfAborted(signal);
  loginAttempt += 1;
  const attempt = loginAttempt;

  const result = await postForm(
    DEVICE_CODE_URL,
    { client_id: CLIENT_ID, scope: SCOPE },
    { signal },
  );
  throwIfAborted(signal);
  const { status, body } = result;
  if (status !== 200 || !body?.device_code || !body.user_code) {
    throw toError(result);
  }

  const expiresAt = toExpiresAt(body.expires_in);
  const done = pollToken({
    deviceCode: body.device_code,
    interval: (Number(body.interval) || 5) * 1000,
    expiresAt,
    attempt,
    signal,
  });
  // 아무도 기다리지 않아도 처리되지 않은 거부가 되지 않게 한다.
  done.catch(() => {});

  return {
    userCode: body.user_code,
    verificationUrl: body.verification_url,
    expiresAt,
    done,
  };
}

async function refresh(refreshToken) {
  const result = await postForm(
    TOKEN_URL,
    {
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    },
    {},
  );

  // 기다리는 동안 연결이 풀렸거나 바뀌었으면 저장값을 건드리지 않는다.
  const auth = readAuth();
  if (auth?.refreshToken !== refreshToken) throw new SyncError('loggedOut');

  const { status, body } = result;
  if (body?.error === 'invalid_grant') {
    clearLocal(SYNC_AUTH_KEY);
    throw new SyncError('loggedOut');
  }
  if (status !== 200 || !body?.access_token) throw toError(result);

  writeLocal(SYNC_AUTH_KEY, {
    ...auth,
    refreshToken: body.refresh_token || refreshToken,
    accessToken: body.access_token,
    expiresAt: toExpiresAt(body.expires_in),
  });
  return body.access_token;
}

/**
 * 유효한 access token을 돌려준다.
 * @param {object} [options]
 * @param {boolean} [options.force] 만료 전이라도 갱신한다.
 * @param {AbortSignal} [options.signal] 이 호출의 대기만 끝낸다.
 */
export async function getAccessToken({ force = false, signal } = {}) {
  if (!isConfigured()) throw new SyncError('notConfigured');
  const auth = readAuth();
  if (!auth) throw new SyncError('loggedOut');
  throwIfAborted(signal);

  if (
    !force &&
    auth.accessToken &&
    auth.expiresAt - Date.now() > EXPIRY_MARGIN
  ) {
    return auth.accessToken;
  }

  const { refreshToken } = auth;
  if (refreshing?.refreshToken !== refreshToken) {
    const entry = { refreshToken };
    entry.promise = refresh(refreshToken).finally(() => {
      if (refreshing === entry) refreshing = null;
    });
    refreshing = entry;
  }
  return abortable(refreshing.promise, signal);
}

/**
 * 이 기기의 연결만 해제한다. Google에 권한 취소를 요청하면 같은 계정으로 연결한
 * 다른 기기의 토큰까지 무효가 되므로 보내지 않는다.
 */
export function unlink() {
  loginAttempt += 1;
  clearLocal(SYNC_AUTH_KEY);
}

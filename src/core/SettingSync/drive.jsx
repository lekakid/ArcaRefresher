import { parseRetryAfter, request } from 'func/http';

import { getAccessToken } from './auth';
import SyncError from './errors';
import { REQUEST_TIMEOUT, parseJson, sleep, throwIfAborted } from './net';

const FILES_URL = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files';
const FILE_FIELDS = 'id,createdTime,appProperties';
const FOLDER_NAME = 'Arca Refresher';
const FOLDER_TYPE = 'application/vnd.google-apps.folder';
// appProperties.kind에 남기는 표시. 이용자가 이름이나 위치를 바꿔도 찾을 수 있다.
const KIND_FOLDER = 'folder';
const KIND_SETTING = 'setting';
// appProperties에 남기는 부모 revision 수
const MAX_PARENTS = 10;
const MAX_RETRY = 4;
const MAX_RETRY_AFTER = 60 * 1000;
const RATE_REASONS = ['rateLimitExceeded', 'userRateLimitExceeded'];

function getRetryAfter(responseHeaders = '') {
  const match = /^retry-after:(.*)$/im.exec(responseHeaders);
  return parseRetryAfter(match?.[1].trim());
}

// 토큰 갱신과 재시도를 맡는다. 성공한 응답만 돌려준다.
async function send(url, { signal, headers, ...options } = {}) {
  let token = await getAccessToken({ signal });
  let renewed = false;
  let retryCount = 0;

  for (;;) {
    throwIfAborted(signal);
    let response = null;
    try {
      response = await request(url, {
        ...options,
        timeout: REQUEST_TIMEOUT,
        headers: { ...headers, Authorization: `Bearer ${token}` },
        signal,
      });
    } catch {
      throwIfAborted(signal);
    }

    const status = response?.status ?? 0;
    if (status >= 200 && status < 300) return response;

    if (status === 401 && !renewed) {
      renewed = true;
      // 다른 요청이 이미 갱신했으면 그 토큰을 쓴다.
      const current = await getAccessToken({ signal });
      token =
        current !== token
          ? current
          : await getAccessToken({ force: true, signal });
      continue;
    }

    const reason = parseJson(response?.responseText)?.error?.errors?.[0]
      ?.reason;
    let code;
    if (status === 0) {
      code = 'network';
    } else if (
      status === 429 ||
      (status === 403 && RATE_REASONS.includes(reason))
    ) {
      code = 'rateLimited';
    } else if (status >= 500) {
      code = 'http';
    } else if (status === 403 && reason === 'storageQuotaExceeded') {
      throw new SyncError('storageFull');
    } else {
      throw new SyncError(status === 404 ? 'notFound' : 'http');
    }

    const retryAfter = getRetryAfter(response?.responseHeaders);
    if (retryCount >= MAX_RETRY || retryAfter > MAX_RETRY_AFTER) {
      throw new SyncError(code);
    }
    const backoff = 1000 * 2 ** retryCount + Math.random() * 1000;
    await sleep(retryAfter ?? backoff, signal);
    retryCount += 1;
  }
}

function parseObject(response) {
  const body = parseJson(response.responseText);
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new SyncError('invalidData');
  }
  return body;
}

function toMeta({ id, createdTime, appProperties = {} }) {
  const parents = Array.from(
    { length: MAX_PARENTS },
    (_, index) => appProperties[`parent${index}`],
  ).filter(Boolean);

  return {
    fileId: id,
    revision: appProperties.revision,
    parents,
    createdTime,
  };
}

// 휴지통의 파일과 다른 사람이 공유한 파일은 제외한다.
function toQuery(kind) {
  return [
    `appProperties has { key='kind' and value='${kind}' }`,
    'trashed = false',
    "'me' in owners",
  ].join(' and ');
}

/**
 * 저장한 파일 목록을 오래된 것부터 돌려준다. revision이 같으면 처음 것만 남긴다.
 * includeAll이면 거르지 않는다(정리와 전체 삭제용).
 */
export async function listFiles({ signal, includeAll = false } = {}) {
  const files = [];
  let pageToken = '';
  do {
    const query = new URLSearchParams({
      spaces: 'drive',
      q: toQuery(KIND_SETTING),
      pageSize: '1000',
      fields: `nextPageToken,files(${FILE_FIELDS})`,
      ...(pageToken && { pageToken }),
    });
    const body = parseObject(await send(`${FILES_URL}?${query}`, { signal }));
    if (!Array.isArray(body.files)) throw new SyncError('invalidData');
    files.push(...body.files);
    pageToken = body.nextPageToken;
  } while (pageToken);

  const sorted = files
    .map(toMeta)
    .sort((a, b) => String(a.createdTime).localeCompare(String(b.createdTime)));
  if (includeAll) return sorted;

  const revisions = new Set();
  return sorted.filter(({ revision }) => {
    if (!revision || revisions.has(revision)) return false;
    revisions.add(revision);
    return true;
  });
}

export async function downloadFile(fileId, { signal } = {}) {
  const url = `${FILES_URL}/${encodeURIComponent(fileId)}?alt=media`;
  return parseObject(await send(url, { signal }));
}

// 저장할 폴더를 찾고 없으면 만든다. 파일은 표시로 찾으므로 폴더가 여럿 생겨도 된다.
async function getFolderId(signal) {
  const query = new URLSearchParams({
    spaces: 'drive',
    q: toQuery(KIND_FOLDER),
    orderBy: 'createdTime',
    pageSize: '1',
    fields: 'files(id)',
  });
  const { files } = parseObject(
    await send(`${FILES_URL}?${query}`, { signal }),
  );
  if (!Array.isArray(files)) throw new SyncError('invalidData');
  if (files[0]?.id) return files[0].id;

  const response = await send(`${FILES_URL}?fields=id`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    data: JSON.stringify({
      name: FOLDER_NAME,
      mimeType: FOLDER_TYPE,
      appProperties: { kind: KIND_FOLDER },
    }),
    signal,
  });
  const { id } = parseObject(response);
  if (!id) throw new SyncError('invalidData');
  return id;
}

/**
 * 새 파일을 만든다. 기존 파일은 덮어쓰지 않는다.
 * @param {{revision: string, parents?: string[], content: object}} file
 */
export async function uploadFile(
  { revision, parents = [], content },
  { signal } = {},
) {
  const folderId = await getFolderId(signal);
  const metadata = {
    name: `setting-${revision}.json`,
    parents: [folderId],
    appProperties: {
      kind: KIND_SETTING,
      revision,
      ...Object.fromEntries(
        parents
          .slice(0, MAX_PARENTS)
          .map((parent, index) => [`parent${index}`, parent]),
      ),
    },
  };
  const boundary = `setting-sync-${Math.random().toString(36).slice(2)}`;
  const data = [
    ...[metadata, content].flatMap((part) => [
      `--${boundary}`,
      'Content-Type: application/json; charset=UTF-8',
      '',
      JSON.stringify(part),
    ]),
    `--${boundary}--`,
    '',
  ].join('\r\n');

  const query = new URLSearchParams({
    uploadType: 'multipart',
    fields: FILE_FIELDS,
  });
  const response = await send(`${UPLOAD_URL}?${query}`, {
    method: 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    data,
    signal,
  });
  return toMeta(parseObject(response));
}

export async function removeFile(fileId, { signal } = {}) {
  const url = `${FILES_URL}/${encodeURIComponent(fileId)}`;
  try {
    await send(url, { method: 'DELETE', signal });
  } catch (error) {
    // 이미 지워진 파일은 성공으로 본다.
    if (error.code !== 'notFound') throw error;
  }
}

// 우클릭 메뉴의 저장, 복사를 하나씩 받는 대기열.
// 화면에 필요한 상태는 slice의 saves에 두고, 직렬화할 수 없는 정보는 여기에 둔다.
import { createPauser, downloadBlob } from 'func/download';
import { saveBlob } from 'func/file';
import { convertToPng } from 'func/image';
import { createUrlRefresher } from 'func/imageUrl';

import { addSave, isPending, removeSave, updateSave } from '../slice';
import info from '../info';

// 진행률을 스토어에 반영하는 최소 간격
const PROGRESS_INTERVAL = 100;
// 성공 표시를 남겨 두는 시간
const DONE_DELAY = 1500;
// 받던 작업이 보류됐다는 표시
const PARKED = Symbol('parked');

// id -> 작업. saves에서 사라진 작업은 버린다.
const jobs = new Map();
let store = null;
let lastSaves = null;
let lastId = 0;
// 지금 받고 있는 작업
let current = null;
let pumping = false;
let listening = false;
// 만료된 주소의 새 서명을 페이지의 모든 작업이 함께 쓴다.
let refresher = null;

const getSaves = () => store.getState()[info.id].saves;
const findSave = (id) => getSaves().find((save) => save.id === id);

function confirmLeave(event) {
  event.preventDefault();
  const message = '지금 창을 닫으면 다운로드가 중단됩니다. 계속하시겠습니까?';
  event.returnValue = message;
  return message;
}

function sync() {
  const saves = getSaves();
  if (saves === lastSaves) return;
  lastSaves = saves;

  const ids = new Set(saves.map((save) => save.id));
  jobs.forEach((job, id) => {
    if (!ids.has(id)) jobs.delete(id);
  });

  // 남은 작업이 있는 동안에만 페이지 이탈을 확인한다.
  const busy = saves.some(isPending);
  if (busy === listening) return;
  listening = busy;
  if (busy) window.addEventListener('beforeunload', confirmLeave);
  else window.removeEventListener('beforeunload', confirmLeave);
}

function update(id, changes) {
  store.dispatch(updateSave({ id, ...changes }));
}

// 작업의 결과를 표시한다. 이미 끝난 작업이면 아무것도 바뀌지 않는다.
function finish(job, status) {
  const { id, loaded, total } = job;
  update(id, { status, loaded, total });
  if (status === 'ok') {
    setTimeout(() => store.dispatch(removeSave(id)), DONE_DELAY);
  }
}

// 클립보드 쓰기는 사용자 동작 안에서 시작해야 한다.
// 이미지는 나중에 job.deliver()로 넘기고, 받지 못하면 job.abandon()으로 알린다.
function startWrite(job) {
  const data = new Promise((resolve, reject) => {
    job.deliver = resolve;
    job.abandon = reject;
  });
  // ClipboardItem을 만들지 못한 경우에도 처리되지 않은 거부가 남지 않게 한다.
  data.catch(() => {});

  const handleFail = (error) => {
    console.warn('[ImageDownloader] 클립보드에 복사하지 못했습니다.', error);
    finish(job, 'fail');
    // 받는 중이면 요청을 끊어 다음 작업으로 넘어간다.
    job.interrupt?.();
  };

  try {
    const item = new ClipboardItem({ 'image/png': data });
    navigator.clipboard.write([item]).then(() => finish(job, 'ok'), handleFail);
  } catch (error) {
    handleFail(error);
  }
}

function createProgressHandler(job) {
  let lastUpdate = 0;
  let lastRetrying = false;

  return ({ loaded, total, retrying }) => {
    job.loaded = loaded;
    job.total = total;

    const now = Date.now();
    if (retrying === lastRetrying && now - lastUpdate < PROGRESS_INTERVAL) {
      return;
    }
    lastUpdate = now;
    lastRetrying = retrying;
    update(job.id, { status: retrying ? 'retry' : 'get', loaded, total });
  };
}

function startDownloadJob(job) {
  refresher ??= createUrlRefresher();
  job.pauser = createPauser();
  job.download = downloadBlob(refresher.apply(job.request.url), {
    onProgress: createProgressHandler(job),
    refreshUrl: refresher.refresh,
    pauser: job.pauser,
  }).then(
    (blob) => ({ blob }),
    (error) => ({ error }),
  );
}

// 작업 하나를 받는다. 보류되면 끝내지 않고 돌아오며, 다시 부르면 이어받는다.
async function runJob(job) {
  const { kind, getFileName } = job.request;
  const isSave = kind === 'save';

  try {
    // 파일 이름을 만들 수 없으면 받지 않는다.
    if (isSave) job.fileName ??= getFileName();

    if (job.download) job.pauser.resume();
    else startDownloadJob(job);
    update(job.id, { status: 'get', loaded: job.loaded, total: job.total });

    // job.interrupt()를 부르면 요청을 끊고 보류한다.
    const interrupted = new Promise((resolve) => {
      job.interrupt = () => job.pauser.pause().then(resolve);
    });
    const result = await Promise.race([
      job.download,
      // 멈추기 전에 받기가 끝났으면 그 결과를 쓴다.
      interrupted.then((parked) => (parked ? PARKED : job.download)),
    ]);

    if (result === PARKED) {
      if (isPending(findSave(job.id))) {
        // 복사에 차례를 넘긴 저장
        update(job.id, {
          status: 'wait',
          loaded: job.loaded,
          total: job.total,
        });
      } else {
        // 쓰기가 거부된 복사는 더 받지 않는다.
        job.done = true;
        job.download = null;
      }
      return;
    }

    job.done = true;
    job.download = null;
    if (result.error) {
      // 갱신기가 실패를 기억하고 있을 수 있어 다음 작업은 새로 만든다.
      refresher = null;
      throw result.error;
    }

    const { blob } = result;
    job.loaded = blob.size;
    job.total = blob.size;

    if (isSave) {
      saveBlob(blob, job.fileName);
      finish(job, 'ok');
      return;
    }

    // 쓰기가 이미 거부됐으면 변환하지 않는다.
    if (!isPending(findSave(job.id))) return;
    // 쓰기만 실패하면 다시 시도할 때 받지 않고 쓴다.
    job.png = await convertToPng(blob);
    job.deliver(job.png);
  } catch (error) {
    job.done = true;
    console.warn('[ImageDownloader] 이미지를 받지 못했습니다.', error);
    // 복사의 결과는 클립보드 쓰기가 거부되면서 정해진다.
    if (isSave) finish(job, 'fail');
    else job.abandon(error);
  } finally {
    job.interrupt = null;
  }
}

// 복사가 가장 먼저고, 저장은 넣은 순서대로다.
function nextJob() {
  const waiting = getSaves()
    .filter(isPending)
    .map((save) => jobs.get(save.id))
    .filter((job) => job && !job.done);

  return waiting.find((job) => job.request.kind === 'copy') ?? waiting[0];
}

async function pump() {
  if (pumping) return;
  pumping = true;

  try {
    for (let job = nextJob(); job; job = nextJob()) {
      current = job;
      await runJob(job);
      current = null;
    }
  } finally {
    current = null;
    pumping = false;
  }
}

function add(request, png = null) {
  lastId += 1;
  const id = `${request.kind}-${lastId}`;
  const job = {
    id,
    request,
    png,
    done: false,
    loaded: 0,
    total: null,
  };
  jobs.set(id, job);
  store.dispatch(addSave({ id, kind: request.kind, path: request.path }));
  // 리듀서가 받아들이지 않은 작업
  if (!findSave(id)) {
    jobs.delete(id);
    return;
  }

  if (request.kind === 'copy') {
    // 이미 받아 둔 이미지는 대기열을 거치지 않고 바로 쓴다.
    if (png) {
      job.done = true;
      job.loaded = png.size;
      job.total = png.size;
    }
    startWrite(job);

    if (png) {
      update(id, { status: 'get', loaded: job.loaded, total: job.total });
      job.deliver(png);
      return;
    }
    // 받던 저장은 보류하고 복사를 먼저 받는다.
    if (current?.request.kind === 'save' && isPending(findSave(id))) {
      current.interrupt?.();
    }
  }

  pump();
}

function connect(targetStore) {
  if (store) return;
  store = targetStore;
  store.subscribe(sync);
}

/**
 * 저장, 복사 작업을 대기열에 넣는다. 복사는 클립보드 쓰기를 바로 시작하므로
 * 사용자 동작을 처리하는 중에 동기적으로 불러야 한다.
 * @param {object} targetStore Redux 스토어
 * @param {object} request
 * @param {'save'|'copy'} request.kind
 * @param {string} request.path             이미지를 구분하는 경로
 * @param {Element} request.element         진행 상황을 표시할 이미지 요소
 * @param {URL} request.url                 받을 주소
 * @param {() => string} [request.getFileName]  저장할 파일 이름을 만든다.
 */
export function enqueueImage(targetStore, request) {
  connect(targetStore);
  add(request);
}

/**
 * 실패한 작업을 새 작업으로 다시 넣는다. 사용자 동작을 처리하는 중에 불러야 한다.
 * @param {string} id 실패한 작업의 id
 */
export function retryImage(id) {
  const job = jobs.get(id);
  if (!job || findSave(id)?.status !== 'fail') return;

  add(job.request, job.png);
}

/**
 * @param {string} id 작업의 id
 * @returns {Element|null} 진행 상황을 표시할 이미지 요소
 */
export function getElement(id) {
  return jobs.get(id)?.request.element ?? null;
}

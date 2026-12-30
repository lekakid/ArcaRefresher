import SyncError from './errors';

export const REQUEST_TIMEOUT = 30 * 1000;

export function throwIfAborted(signal) {
  if (signal?.aborted) throw new SyncError('aborted');
}

// signal이 중단되면 바로 끝나는 대기. 타이머와 리스너를 남기지 않는다.
export function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new SyncError('aborted'));
      return;
    }

    let timer = null;
    const handleAbort = () => {
      clearTimeout(timer);
      reject(new SyncError('aborted'));
    };
    timer = setTimeout(() => {
      signal?.removeEventListener('abort', handleAbort);
      resolve();
    }, ms);
    signal?.addEventListener('abort', handleAbort, { once: true });
  });
}

// 여럿이 함께 기다리는 작업은 두고, signal을 중단한 쪽의 대기만 끝낸다.
export function abortable(promise, signal) {
  if (!signal) return promise;

  return new Promise((resolve, reject) => {
    const handleAbort = () => reject(new SyncError('aborted'));
    if (signal.aborted) handleAbort();
    else signal.addEventListener('abort', handleAbort, { once: true });

    promise
      .then(resolve, reject)
      .finally(() => signal.removeEventListener('abort', handleAbort));
  });
}

// JSON이 아니면 undefined. 파싱 오류에는 본문 일부가 담기므로 밖으로 넘기지 않는다.
export function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

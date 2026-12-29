/**
 * 다시 만들 수 있는 데이터를 담는 IndexedDB 캐시.
 * DB와 object store는 하나를 함께 쓰고, 키는 `[moduleId, key]`로 모듈마다 나눈다.
 */
const DB_NAME = 'AR_CACHE';
const STORE_NAME = 'cache';
// 버전은 올리지 않는다. 값 구조가 바뀌면 키에 버전을 붙인다.
const DB_VERSION = 1;

let opening = null;

function openDatabase() {
  if (opening) return opening;

  const current = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => {
      const db = request.result;
      // 연결이 끊기면 다음 호출에서 다시 연다.
      const drop = () => {
        db.close();
        if (opening === current) opening = null;
      };
      db.onversionchange = drop;
      db.onclose = drop;
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  });
  // 열기에 실패한 것은 기억하지 않는다.
  current.catch(() => {
    if (opening === current) opening = null;
  });
  opening = current;
  return current;
}

// 트랜잭션 하나를 실행해 [성공 여부, 결과]를 돌려준다. 던지지 않는다.
async function run(mode, action) {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, mode);
      const request = action(transaction.objectStore(STORE_NAME));
      transaction.oncomplete = () => resolve([true, request.result]);
      transaction.onabort = () => reject(transaction.error);
    });
  } catch (error) {
    console.warn('[Cache] 캐시를 사용하지 못했습니다.', error);
    return [false, undefined];
  }
}

/**
 * 모듈 전용 캐시를 만듭니다.
 *
 * - 다시 만들 수 있는 데이터만 넣습니다. 브라우저가 언제든 지울 수 있습니다.
 * - 설정 내보내기에 포함되지 않고, 설정 초기화 때 지워집니다.
 * - 같은 사이트의 탭끼리 공유하지만 다른 탭에 변경을 알리지 않습니다.
 * - 저장하는 값의 구조가 바뀌면 키에 버전을 붙입니다(`v2:키`).
 *
 * 모든 함수는 비동기이며 던지지 않습니다.
 * @param {string} moduleId     모듈 id(`info.id`)
 * @returns {{
 *   get: (key: string) => Promise<any>,
 *   set: (key: string, value: any) => Promise<boolean>,
 *   delete: (key: string) => Promise<boolean>,
 *   keys: () => Promise<string[]>,
 *   clear: () => Promise<boolean>,
 * }}
 * `get`은 값이 없거나 실패하면 undefined, `keys`는 실패하면 빈 배열입니다.
 * `set`, `delete`, `clear`는 트랜잭션이 완료되면 true입니다.
 * 값은 IndexedDB에 복제할 수 있는 것(Blob, 일반 객체 등)만 넣습니다.
 */
export function createCache(moduleId) {
  // 배열은 문자열보다 뒤에 정렬되므로 이 모듈의 모든 키를 포함한다.
  const range = () => IDBKeyRange.bound([moduleId], [moduleId, []]);

  return {
    async get(key) {
      const [, value] = await run('readonly', (store) =>
        store.get([moduleId, key]),
      );
      return value;
    },
    async set(key, value) {
      const [ok] = await run('readwrite', (store) =>
        store.put(value, [moduleId, key]),
      );
      return ok;
    },
    async delete(key) {
      const [ok] = await run('readwrite', (store) =>
        store.delete([moduleId, key]),
      );
      return ok;
    },
    async keys() {
      const [, keys = []] = await run('readonly', (store) =>
        store.getAllKeys(range()),
      );
      return keys.map(([, key]) => key);
    },
    async clear() {
      const [ok] = await run('readwrite', (store) => store.delete(range()));
      return ok;
    },
  };
}

/**
 * 모든 모듈의 캐시를 비웁니다. 던지지 않습니다.
 * @returns {Promise<boolean>}
 */
export async function clearAllCache() {
  const [ok] = await run('readwrite', (store) => store.clear());
  return ok;
}

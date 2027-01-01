/**
 * 한 페이지에서 설치본 하나만 실행되게 하는 잠금.
 * src/index.jsx에서 core/StartTiming/start 바로 다음의 import여야 하며(documentElement와 body가
 * 있어야 한다), 다른 앱 코드를 import하지 않는다.
 * 동적 import를 쓰면 빌드 형식이 바뀌므로 쓰지 않는다.
 */
import { GM_info } from '$';
import { getInstallId } from 'store/storage';

// 확장 프로그램끼리 JS 환경이 격리돼 있어도 보이도록 <html> 속성으로 공유한다.
const ATTR_RUNNING = 'data-ar-running';
const ATTR_WAITING = 'data-ar-waiting';
const ATTR_INSTANCES = 'data-ar-instances';

const MEMORY_KEY = 'AR_SINGLE_INSTANCE';
const LATE_DURATION = 24 * 60 * 60 * 1000;
// 로드가 끝난 뒤 시작됐을 때 기억한 설치본을 기다리는 시간. 길면 적용 전 화면이 오래 보인다.
const ARRIVAL_TIMEOUT = 100;
// 이용자가 고른 설치본이 이만큼 연달아 도착하지 않으면 삭제된 것으로 본다.
const MISSED_LIMIT = 3;
const RANK = { release: 0, nightly: 1 };

const root = document.documentElement;

function getInstanceList() {
  try {
    const list = JSON.parse(root.getAttribute(ATTR_INSTANCES));
    if (!Array.isArray(list)) return [];
    return list.filter((i) => typeof i?.id === 'string' && i.kind in RANK);
  } catch {
    return [];
  }
}

function readMemory() {
  let data;
  try {
    data = JSON.parse(localStorage.getItem(MEMORY_KEY));
  } catch {
    data = null;
  }

  return {
    id: typeof data?.id === 'string' ? data.id : null,
    pinned: typeof data?.pinned === 'string' ? data.pinned : null,
    // 고른 설치본이 연달아 도착하지 않은 페이지 수
    missed: Number.isInteger(data?.missed) ? data.missed : 0,
    late:
      data?.late && typeof data.late === 'object' && !Array.isArray(data.late)
        ? data.late
        : {},
    noticed: Array.isArray(data?.noticed) ? data.noticed : [],
  };
}

function updateMemory(update) {
  const memory = readMemory();
  const prev = JSON.stringify(memory);
  update(memory);
  const next = JSON.stringify(memory);
  if (prev === next) return;

  try {
    localStorage.setItem(MEMORY_KEY, next);
  } catch (error) {
    console.warn('[ArcaRefresher] 실행할 설치본을 기억하지 못함', error);
  }
}

function lock(self) {
  root.setAttribute(ATTR_RUNNING, self.id);
  updateMemory((memory) => {
    delete memory.late[self.id];

    if (memory.pinned === self.id) {
      memory.missed = 0;
    } else if (memory.pinned && memory.id === memory.pinned) {
      // 고른 설치본이 오지 않아 대신 실행한다. 삭제된 것으로 볼 때까지는 계속 우선한다.
      memory.missed += 1;
      if (memory.missed < MISSED_LIMIT) return;
    }
    memory.id = self.id;
  });
}

// 다른 설치본이 이미 실행 중일 때, 다음 페이지를 위한 기억만 정리한다.
function lose(self) {
  const runningId = root.getAttribute(ATTR_RUNNING);
  const running = getInstanceList().find((i) => i.id === runningId);

  updateMemory((memory) => {
    // 삭제된 것으로 봤더라도 다시 도착하면 이용자의 선택을 따른다.
    if (memory.pinned === self.id) {
      memory.id = self.id;
      memory.missed = 0;
      return;
    }
    // 고른 설치본이 잠시 오지 않은 페이지에서도 우선권을 가져가지 않는다.
    if (memory.pinned && memory.id === memory.pinned) return;

    // 기억돼 있었는데 늦게 도착했으면 한동안 주장하지 않는다.
    if (root.getAttribute(ATTR_WAITING) === self.id) {
      memory.late[self.id] = Date.now();
      return;
    }
    if (Date.now() - memory.late[self.id] < LATE_DURATION) return;

    if (running && RANK[self.kind] > RANK[running.kind]) memory.id = self.id;
  });
}

const never = () => new Promise(() => {});

/**
 * @return {Promise|null} 바로 잠갔으면 null, 아니면 잠갔을 때만 끝나는 Promise
 */
function acquire() {
  const self = {
    id: getInstallId(),
    kind: GM_info.script.name.includes('Nightly') ? 'nightly' : 'release',
    handler: GM_info.scriptHandler,
    version: GM_info.script.version,
  };

  const list = getInstanceList();
  if (!list.some((i) => i.id === self.id)) {
    root.setAttribute(ATTR_INSTANCES, JSON.stringify([...list, self]));
  }

  if (root.hasAttribute(ATTR_RUNNING)) {
    lose(self);
    return never();
  }

  const { id } = readMemory();
  if (!id || id === self.id) {
    lock(self);
    return null;
  }

  // 기억한 설치본이 도착할 때까지 DOMContentLoaded를 기한으로 기다린다. 이미 지났으면 잠시만 기다린다.
  // 기억한 설치본은 도착하는 즉시 잠그므로, 기한을 다 쓰는 것은 도착하지 않을 때뿐이다.
  root.setAttribute(ATTR_WAITING, id);

  // 잠갔으면 true. 물러난 경우에는 순위가 높은 쪽이 직접 경합해서 잠근다.
  const contend = () => {
    if (root.hasAttribute(ATTR_RUNNING)) {
      lose(self);
      return false;
    }
    // 안정 정렬이라 순위가 같으면 먼저 도착한 쪽이 앞에 남는다.
    const [top] = getInstanceList().sort((a, b) => RANK[b.kind] - RANK[a.kind]);
    if (top && top.id !== self.id) return false;

    lock(self);
    return true;
  };

  return new Promise((resolve) => {
    const handleTimeout = () => {
      if (contend()) resolve();
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', handleTimeout, {
        once: true,
      });
    } else {
      setTimeout(handleTimeout, ARRIVAL_TIMEOUT);
    }
  });
}

/**
 * 이 페이지에 도착한 설치본 목록과 실행 중인 설치본 ID를 반환합니다.
 */
export function getInstances() {
  return {
    list: getInstanceList(),
    runningId: root.getAttribute(ATTR_RUNNING),
  };
}

/**
 * 설치본 목록이 바뀔 때마다 알립니다.
 * @return {function} 구독 해제 함수
 */
export function observeInstances(callback) {
  const observer = new MutationObserver(callback);
  observer.observe(root, { attributeFilter: [ATTR_INSTANCES] });
  return () => observer.disconnect();
}

/**
 * 사용할 설치본을 고릅니다. 새로고침해야 적용됩니다.
 */
export function selectInstance(id) {
  updateMemory((memory) => {
    memory.id = id;
    memory.pinned = id;
    memory.missed = 0;
  });
}

export function getNoticedIds() {
  return readMemory().noticed;
}

export function markNoticed(ids) {
  updateMemory((memory) => {
    memory.noticed = [...new Set([...memory.noticed, ...ids])];
  });
}

// 개발 서버의 스크립트는 잠금 없이 바로 실행한다.
const pending = import.meta.env.DEV ? null : acquire();
if (pending) await pending;

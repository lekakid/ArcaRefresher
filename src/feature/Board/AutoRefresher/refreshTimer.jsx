// 자동 새로고침 일정 관리. Node에서 단독으로 검사할 수 있도록 import를 두지 않는다.

export const REFRESH_STEPS = [5, 10, 20, 40, 60]; // 초

const TRIES_PER_STEP = 3; // 간격을 늘리기 전에 같은 간격으로 시도하는 횟수
const BUSY_RETRY = 1000; // ms
const JITTER = 0.2;

/**
 * 다음 새로고침 기한 하나와 타이머 하나로 새로고침 일정을 관리한다.
 * 연결 중에는 알림이 있을 때만, 끊긴 동안에는 반복해서 새로고침한다.
 */
export function createRefreshTimer({
  connected,
  paused,
  refresh,
  isBusy,
  onCycle,
  random = Math.random,
}) {
  let level = 0;
  let tries = 0; // 지금 간격에서 새 게시물 없이 끝난 횟수
  let isConnected = connected;
  let isPaused = paused;
  let everConnected = connected;

  let deadline = null;
  let timer = null;
  let started = false;
  let disposed = false;
  let requesting = false;
  let cycle = null; // 마지막으로 onCycle에 알린 값
  let cycleId = 0;
  let countedAt = 0; // cycle을 세기 시작한 시각
  let progress = 0; // 지금 기한에서 일시정지 전까지 표시한 진행률(0~1)

  // 요청을 시작한 뒤에 생긴 일
  let notified = false; // 새 게시물 알림
  let reconnected = false; // 재연결(놓친 알림 보충 필요)
  let stepReset = false; // 단계 초기화

  const delayOf = () => REFRESH_STEPS[level] * 1000;
  const withJitter = (ms) => ms * (1 + random() * JITTER);

  function stopCounting() {
    progress = 0;
    if (!cycle) return;
    cycle = null;
    onCycle(null);
  }

  // 멈춘 위치에서 이어서 표시할 수 있도록 진행률을 남긴다
  function pauseCounting() {
    if (!cycle) return;
    const ratio = Math.min(1, (Date.now() - countedAt) / cycle.delay);
    progress += (1 - progress) * ratio;
    cycle = { ...cycle, paused: true };
    onCycle(cycle);
  }

  function clearTimer() {
    clearTimeout(timer);
    timer = null;
  }

  // 기한이나 일시정지 상태가 바뀌면 타이머를 다시 건다
  function arm() {
    if (!started || disposed || requesting) return;

    clearTimer();
    if (deadline === null) {
      stopCounting();
      return;
    }
    if (isPaused) {
      pauseCounting();
      return;
    }

    const delay = Math.max(0, deadline - Date.now());
    timer = setTimeout(fire, delay);

    if (delay === 0) {
      stopCounting();
      return;
    }
    cycleId += 1;
    countedAt = Date.now();
    cycle = {
      id: cycleId,
      delay,
      interval: REFRESH_STEPS[level],
      progress,
      paused: false,
    };
    onCycle(cycle);
  }

  function schedule(delay) {
    stopCounting(); // 기한이 새로 정해지면 처음부터 표시
    deadline = Date.now() + delay;
    arm();
  }

  function cancel() {
    deadline = null;
    arm();
  }

  function resetLevel() {
    level = 0;
    tries = 0;
  }

  // 같은 간격으로 정해진 횟수만큼 시도한 뒤에 한 단계 늘린다
  function raiseLevel() {
    tries += 1;
    if (tries < TRIES_PER_STEP) return;

    level = Math.min(level + 1, REFRESH_STEPS.length - 1);
    tries = 0;
  }

  function finish(count) {
    requesting = false;
    if (disposed) return;

    const failed = typeof count !== 'number';

    if (!isConnected) {
      // 요청 중에 단계가 초기화됐으면 이번 결과로 조절하지 않는다
      if (!stepReset) {
        if (failed || count === 0) raiseLevel();
        else resetLevel();
      }
      schedule(withJitter(delayOf()));
      return;
    }

    if (reconnected) {
      resetLevel();
      schedule(withJitter(delayOf()));
      return;
    }

    if (failed) {
      // 알림이 처리되지 않았으므로 간격을 늘려 재시도
      raiseLevel();
      schedule(delayOf());
      return;
    }

    resetLevel();
    if (notified) schedule(delayOf());
    else cancel();
  }

  function fire() {
    timer = null;
    if (disposed || isPaused || requesting || deadline === null) return;

    if (isBusy()) {
      timer = setTimeout(fire, BUSY_RETRY);
      return;
    }

    deadline = null;
    notified = false;
    reconnected = false;
    stepReset = false;
    requesting = true;

    new Promise((resolve) => {
      resolve(refresh());
    }).then(finish, () => finish(null));
  }

  return {
    start() {
      if (started || disposed) return;
      started = true;

      if (!isConnected) schedule(withJitter(delayOf()));
      else if (notified) schedule(delayOf());
    },

    notify() {
      if (disposed) return;
      notified = true;

      if (started && !requesting && isConnected && deadline === null) {
        schedule(delayOf());
      }
    },

    setConnected(value) {
      if (disposed || value === isConnected) return;
      isConnected = value;
      resetLevel();

      if (!value) {
        stepReset = true;
        // 이미 센 기한이 있으면 유지
        if (started && !requesting && deadline === null) {
          schedule(withJitter(delayOf()));
        }
        return;
      }

      const first = !everConnected;
      everConnected = true;
      if (!started) return;

      if (requesting) {
        if (!first) reconnected = true;
        return;
      }

      // 놓친 알림 보충. 첫 연결이면 아직 반영하지 않은 알림만 처리
      if (!first) schedule(withJitter(delayOf()));
      else if (notified) schedule(delayOf());
      else cancel();
    },

    // 탭을 다시 연 시점에 호출한다. 가려져 있던 시간이 마지막 대기 시간보다 길었으면 바로 새로고침한다.
    // 끊긴 동안의 반복은 가장 짧은 간격(5초)부터 다시 센다. 연결 중에는 알림을 기준으로 하므로 유지
    restart(hiddenMs = 0) {
      if (!started || disposed) return;

      const missed = hiddenMs > delayOf();
      if (!isConnected) {
        resetLevel();
        if (requesting) stepReset = true;
        else schedule(missed ? 0 : withJitter(delayOf()));
        return;
      }

      if (missed && !requesting) {
        resetLevel();
        schedule(0);
      }
    },

    setPaused(value) {
      if (disposed || value === isPaused) return;
      isPaused = value;
      arm();
    },

    dispose() {
      if (disposed) return;
      disposed = true;
      deadline = null;
      clearTimer();
      stopCounting();
    },
  };
}

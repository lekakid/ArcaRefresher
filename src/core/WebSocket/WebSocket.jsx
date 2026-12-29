import { unsafeWindow } from '$';

const ARCA_HOST = 'arca.live';
const ARCA_PATHNAME = '/arcalive';

export const modifierList = [];

const OriginWebSocket = unsafeWindow.WebSocket;

// 열려 있는 소켓. 재연결 때 옛 소켓의 close가 새 소켓의 open보다 늦을 수 있어
// boolean 대신 소켓 단위로 추적한다.
const openSockets = new Set();
const connectionListeners = new Set();

export function isConnected() {
  return openSockets.size > 0;
}

// 연결 여부가 바뀔 때 listener를 부른다. 해제 함수를 반환한다.
export function subscribeConnection(listener) {
  connectionListeners.add(listener);
  return () => {
    connectionListeners.delete(listener);
  };
}

function trackSocket(socket, open) {
  const before = isConnected();
  if (open) openSockets.add(socket);
  else openSockets.delete(socket);

  const after = isConnected();
  if (before === after) return;

  connectionListeners.forEach((listener) => {
    try {
      listener(after);
    } catch (error) {
      console.warn(
        '[ArcaRefresher] WebSocket connection listener error',
        error,
      );
    }
  });
}

// 구독 콜백을 적용해 전달할 데이터를 반환한다. null이면 메시지를 차단한다.
function modifyMessage(message) {
  if (modifierList.length === 0 || typeof message !== 'string') return message;

  const sep = message.indexOf('|');
  const type = sep < 0 ? message : message.slice(0, sep);
  const raw = sep < 0 ? '' : message.slice(sep + 1);
  let originalData;
  try {
    originalData = raw ? JSON.parse(raw) : undefined;
  } catch (_) {
    return message;
  }

  // 사이트 이벤트 전 처리
  let data = originalData;
  modifierList.forEach((callback) => {
    try {
      data = callback(type, data, originalData);
    } catch (error) {
      console.warn('[ArcaRefresher] WebSocket subscriber error', error);
    }
  });

  if (data === originalData) return message;
  if (data === null) return null;
  if (data === undefined) {
    console.warn('[WebSocket] return 잘못함');
    return null;
  }

  return `${type}|${JSON.stringify(data)}`;
}

// 사이트에 원본 소켓을 그대로 넘기고 들어오는 메시지만 가공한다.
// 재연결은 사이트가 처리하며, 이때 만드는 새 소켓도 여기를 거친다.
function hookSocket(socket) {
  let forwarding = false;

  // 사이트가 소켓을 받기 전에 등록하므로 항상 가장 먼저 실행된다
  socket.addEventListener(
    'message',
    (e) => {
      // 아래에서 다시 발생시킨 메시지
      if (forwarding) return;

      const data = modifyMessage(e.data);
      if (data === e.data) return;

      e.stopImmediatePropagation();
      if (data === null) return;

      const { origin, lastEventId } = e;
      forwarding = true;
      try {
        socket.dispatchEvent(
          new unsafeWindow.MessageEvent('message', {
            data,
            origin,
            lastEventId,
          }),
        );
      } finally {
        forwarding = false;
      }
    },
    { capture: true },
  );
  socket.addEventListener('open', () => {
    console.info('[ArcaRefresher] Arcalive Websocket connected');
    trackSocket(socket, true);
  });
  socket.addEventListener('close', () => {
    trackSocket(socket, false);
  });
  socket.addEventListener('error', (e) => {
    console.warn('[ArcaRefresher] Arcalive Websocket error', e);
  });

  console.info('[ArcaRefresher] WebSocket Hooked');
}

unsafeWindow.WebSocket = new Proxy(OriginWebSocket, {
  construct(target, args, newTarget) {
    const socket = Reflect.construct(target, args, newTarget);
    const { host, pathname } = new URL(socket.url);
    if (host === ARCA_HOST && pathname === ARCA_PATHNAME) hookSocket(socket);

    return socket;
  },
});

import { GM_info } from '$';

const CHANNEL_NAME = 'AR_SYNC_MONKEY';

// @temporary 4.0.0 이전 버전 탭의 저장 중단
/**
 * 3.44.1 이하 버전은 설치본 구분 없는 기존 채널을 쓴다. 이미 열려 있는 그 탭들이
 * 예전 설정으로 덮어쓰지 않도록, 버전이 바뀌었음을 알려 저장을 멈추게 한다.
 */
function notifyLegacyTabs(windowId) {
  const legacyChannel = new BroadcastChannel(CHANNEL_NAME);
  legacyChannel.postMessage({
    type: '__VersionInfo__/$setLastVersion',
    payload: GM_info.script.version,
    // 비어 있으면 이전 버전이 자기 탭의 액션으로 보고 저장해 버린다.
    $windowId: windowId,
  });
  legacyChannel.close();
}

/**
 * 같은 설치본의 탭끼리 액션을 주고받는 채널을 엽니다.
 * @param {string} installId  설치본 ID
 */
export function createSyncChannel(installId) {
  const currentWindowId = crypto.randomUUID();
  // @temporary 4.0.0 이전 버전 탭의 저장 중단
  notifyLegacyTabs(currentWindowId);

  const channel = new BroadcastChannel(`${CHANNEL_NAME}:${installId}`);

  return {
    post(action) {
      channel.postMessage({ ...action, $windowId: currentWindowId });
    },
    subscribe(listener) {
      channel.onmessage = ({ data }) => {
        // 현재 창이랑 같은 동기화 액션 무시
        if (data.$windowId === currentWindowId) return;
        listener(data);
      };
    },
  };
}

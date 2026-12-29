import { useSyncExternalStore } from 'react';
import { isConnected, subscribeConnection } from './WebSocket';

/**
 * 사이트 웹소켓의 연결 여부를 반환하는 훅입니다.
 *
 * @returns {boolean}
 */
export default function useArcaSocketConnected() {
  return useSyncExternalStore(subscribeConnection, isConnected);
}

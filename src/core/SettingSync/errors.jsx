/**
 * 동기화 중 이용자에게 안내할 수 있는 오류. 토큰이나 응답 본문을 담지 않는다.
 *
 * code
 * - notConfigured: 클라이언트 값이 비어 있음
 * - loggedOut: 연결되지 않았거나 연결이 풀림
 * - denied: 이용자가 거절했거나 필요한 권한을 허용하지 않음
 * - expired: 로그인 코드가 만료됨
 * - network: 연결 실패 또는 시간 초과
 * - rateLimited: 재시도한 뒤에도 요청 한도 초과
 * - storageFull: 이용자의 Drive 용량 부족
 * - notFound: 파일이 이미 지워짐
 * - http: 그 밖의 응답 오류
 * - invalidData: 파일을 읽을 수 없음
 * - unsupported: 이 스크립트보다 새 형식의 파일
 * - noData: 자동 동기화 중 Drive에 동기화 파일이 없음
 * - busy: 다른 탭에서 동기화 중
 * - blocked: 이 탭의 저장이 중지됨
 * - aborted: 이용자가 취소함
 */
export default class SyncError extends Error {
  constructor(code, options) {
    super(code, options);
    this.name = 'SyncError';
    this.code = code;
  }
}

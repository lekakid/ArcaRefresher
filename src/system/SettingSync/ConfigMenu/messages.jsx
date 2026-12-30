// 화면에 보여줄 오류 안내와 모듈 이름
import { TEMP_ARTICLE_ITEM } from 'store/sync/importFile';

const ERROR_MESSAGES = {
  notConfigured:
    '이 빌드에는 Google 연결 정보가 없어 동기화를 사용할 수 없습니다.',
  loggedOut: 'Google Drive 연결이 풀렸습니다. 다시 연결해 주세요.',
  denied:
    '권한이 허용되지 않았습니다. 다시 연결하면서 Drive 파일 권한을 허용해 주세요.',
  expired: '로그인 코드가 만료되었습니다. 코드를 다시 받아 주세요.',
  network:
    'Google에 연결하지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.',
  rateLimited: '요청이 너무 많습니다. 잠시 뒤에 다시 시도해 주세요.',
  storageFull:
    'Google Drive 용량이 부족합니다. 공간을 확보한 뒤 다시 시도해 주세요.',
  notFound: 'Drive의 파일이 그사이에 지워졌습니다. 다시 시도해 주세요.',
  http: 'Google이 요청을 처리하지 못했습니다. 잠시 뒤에 다시 시도해 주세요.',
  invalidData:
    'Google의 응답이나 Drive의 파일을 읽을 수 없습니다. 계속되면 Drive 데이터를 삭제한 뒤 다시 동기화해 주세요.',
  unsupported:
    'Drive의 설정이 더 새 버전의 리프레셔로 저장되었습니다. 리프레셔를 업데이트해 주세요.',
  busy: '다른 탭에서 동기화하고 있습니다. 끝난 뒤에 다시 시도해 주세요.',
  blocked:
    '이 탭은 설정 저장이 중지된 상태입니다. 페이지를 새로고침한 뒤 다시 시도해 주세요.',
  aborted: '취소했습니다.',
  noData: 'Drive에 동기화 데이터가 없습니다.',
  invalid:
    '설정 파일을 읽을 수 없습니다. 리프레셔에서 내보낸 파일인지 확인해 주세요.',
};

// 자동 동기화를 멈춘 이유. 알림과 설정 화면에서 함께 쓴다.
export const STOPPED_MESSAGES = {
  loggedOut:
    'Google Drive 연결이 풀려 자동 동기화를 멈췄습니다. 다시 연결해 주세요.',
  storageFull:
    "Google Drive 용량이 부족해 자동 동기화를 멈췄습니다. 공간을 확보한 뒤 '지금 동기화'를 눌러 주세요.",
  noData:
    "Drive에 동기화 데이터가 없어 자동 동기화를 멈췄습니다. 현재 사용 중인 설정을 올리려면 '지금 동기화'를 눌러 주세요.",
  unsupported:
    "Drive의 설정이 더 새 버전의 리프레셔로 저장되어 자동 동기화를 멈췄습니다. 리프레셔를 업데이트한 뒤 '지금 동기화'를 눌러 주세요.",
};

export function getErrorMessage(error) {
  return (
    ERROR_MESSAGES[error?.code] ??
    '알 수 없는 오류가 발생했습니다. 페이지를 새로고침한 뒤 다시 시도해 주세요.'
  );
}

const moduleInfos = import.meta.glob(
  [
    '/src/core/*/info.jsx',
    '/src/system/*/info.jsx',
    '/src/feature/*/*/info.jsx',
    '!/src/feature/_*/**',
  ],
  { eager: true, import: 'default' },
);
const moduleNames = new Map(
  Object.values(moduleInfos).map(({ id, name }) => [id, name]),
);

export function getModuleName(id) {
  if (id === TEMP_ARTICLE_ITEM) return '임시 저장한 글';
  return moduleNames.get(id) ?? id;
}

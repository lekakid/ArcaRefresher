// Google Cloud Console에서 'TV 및 입력 기능이 제한된 기기' 유형으로 만든 OAuth 클라이언트 값이다.
// 로컬은 .env, 배포는 GitHub Actions 시크릿에서 읽는다. 없으면 동기화를 쓸 수 없다.
// 배포하는 유저스크립트에 그대로 담기므로 누구나 볼 수 있지만, 저장소에는 커밋하지 않는다.
export const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '';
export const CLIENT_SECRET = import.meta.env.VITE_GOOGLE_CLIENT_SECRET ?? '';

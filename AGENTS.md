# Arca Refresher

아카라이브(arca.live)에서 동작하는 Tampermonkey 유저스크립트. React 18, MUI 9, Redux Toolkit, Vite(vite-plugin-monkey)를 쓰는 JavaScript(JSX) 프로젝트다.

## 명령어

- `pnpm install`: 의존성 설치. 패키지 매니저는 pnpm만 쓴다(npm, yarn으로 설치하지 않는다).
- `pnpm run dev`: 개발 서버(포트 3000, 사용 중이면 다음 빈 포트). 열린 페이지에서 개발용 스크립트를 설치한다.
- `pnpm run lint`: ESLint
- `pnpm exec prettier --check "src/**/*.jsx"`: 포맷 검사
- `pnpm run build`: 나이틀리 빌드(`dist/ArcaRefresher.nightly.user.js`)
- `pnpm run build:release`: 릴리스 빌드(`dist/ArcaRefresher.user.js`)

## 구조

- `src/core/{모듈}`: 다른 기능이 가져다 쓰거나, 다른 기능의 파일을 모아 화면이나 동작을 제공하는 기반 모듈. id는 `__이름__` 형식
- `src/system/{모듈}`: 버전, 데이터, 설치본처럼 스크립트 자체를 관리하는 모듈. id는 `__이름__` 형식. `core`와 `feature`에서 직접 import하지 않는다
- `src/feature/{그룹}/{기능}`: 빼도 다른 기능에 영향이 없는 개별 기능. 그룹은 Site, Board, Article, Write, User
- `src/store`: Redux 스토어, 저장과 탭 간 동기화, 캐시(IndexedDB)
- `src/constants`: 사이트 선택자(`selector.jsx`), 커스텀 이벤트(`event.jsx`), 최소 지원 버전(`version.jsx`)
- `src/components`, `src/func`: 공용 컴포넌트와 함수
- `userscript.meta.js`: 유저스크립트 메타데이터

`src` 바로 아래의 이름은 절대 경로로 import한다(`core/LoadChecker`, `func/user`). npm 패키지와 이름이 겹치면 `src`가 우선하므로 겹치는 이름을 만들지 않는다. 최상위 폴더를 추가하면 `jsconfig.json`의 `paths`도 맞춘다.

## 브랜치

- 작업 브랜치는 `develop`에서 만들고 `develop`으로 머지한다. `master`에는 사용자의 요청 없이 직접 커밋하지 않는다.
- 다음 패치로 배포할 수정만 `hotfix`에서 `fix/이름` 브랜치를 만들고 `hotfix`에 스쿼시 머지한다.
  - `hotfix`는 사용자가 요청하거나 핫픽스로 진행하는 계획을 승인했을 때 `master`에서 만들고, 이미 있으면 그대로 쓴다.
  - `develop`에 이미 있는 수정을 패치에 넣을 때는 `develop`을 머지하지 않고, 그 수정의 커밋만 `hotfix`에 체리픽한다.
- `release`는 다음 마이너 버전의 배포를 준비하는 브랜치다. `pnpm run minor`가 만들고 `pnpm run release`가 삭제한다.
  - 배포할 버전의 버그 수정만 `release`에서 `fix/이름` 브랜치를 만들어 `release`에 스쿼시 머지한다. 새 기능은 `develop`에 넣는다.
  - 수정을 머지할 때마다 그 커밋을 `develop`에 체리픽한다. 두 브랜치를 직접 머지하지 않으며, 배포할 때 `pnpm run release`가 `release`를 `develop`에 한 번 머지한다.
  - 배포할 버전의 수정 PR은 `release`로 받아 스쿼시 머지한다. GitHub에서 머지하면 로컬 `release`에 받아 온 뒤 `develop`에 체리픽한다.
  - 배포한 뒤 열린 PR의 대상을 `develop`으로 바꾸고 원격 `release`를 삭제한다. 삭제하기 전에 사용자에게 확인받는다.
  - 저장된 설정의 `version`과 `migrations`는 바꾸지 않는다. 꼭 필요하면 사용자에게 확인받는다.
  - `release`가 있는 동안에는 `hotfix`를 만들지 않는다. 급한 수정은 `release`에 넣고 배포를 앞당길지 제안한다.
- 버그 수정 계획에는 `master`에도 있는 문제인지 확인해 적는다.
  - 있으면 `hotfix`와 `develop` 중 어디서 작업할지 추천안과 근거를 함께 적고, 계획을 승인받으면 그 브랜치로 진행한다.
  - `release`가 있으면 `hotfix` 대신 `release`에도 있는 문제인지 확인하고, `release`와 `develop` 중에서 추천한다.
- `humanity`는 사람이 직접 작성한 마지막 코드를 보관하는 브랜치다. 수정하지 않는다.

## 코드 스타일

- `src`의 파일은 JSX가 없어도 `.jsx` 확장자를 쓴다. 포맷은 Prettier 설정을 따른다.
- 컴포넌트 props에는 `propTypes`를 선언한다.
- 화면 문구와 주석은 한국어로 쓴다.

## 기능 모듈

`src/feature/_Template`을 복사해 시작한다. 아래 경로는 `import.meta.glob`이 자동으로 수집하므로 이름을 바꾸지 않으며, 등록 코드는 따로 필요 없다.

| 파일 | 기본 내보내기 |
| --- | --- |
| `index.jsx` | `{ Feature, info }` (화면 처리가 없으면 `{ info }`) |
| `slice.jsx` | `[info.id, slice.reducer]` |
| `ConfigMenu/index.jsx` | 설정 메뉴 정보(`ConfigMenuInfo`) |
| `ContextMenu/index.jsx` | 우클릭 메뉴 정보(`ContextMenuInfo`) |
| `ShortKey.jsx` | 단축키 정보(`ShortKeyInfo`). 동작은 `useShortKey`로 연결 |

- `info.id`는 폴더 이름과 같고 전체에서 유일해야 한다. 저장소 키로도 쓰이므로 배포된 id를 바꿀 때는 `migrations`의 `sources`로 기존 설정을 옮긴다.
- 저장할 설정이 있는 기능의 slice는 `createConfigSlice`로 만든다. `createSlice`를 직접 쓸 때는 `name`을 반드시 `info.id`로 한다. 저장과 동기화가 액션 이름의 앞부분으로 slice를 찾는다.
- 기능에서 `core/ConfigMenu`, `core/ContextMenu`, `core/ShortKey`를 쓸 때는 `index.jsx` 대신 `components`, `hooks` 하위 경로를 import한다.
  - 세 모듈은 glob으로 모든 기능의 메뉴나 단축키를 수집하므로 `index.jsx`를 import하면 순환 참조가 생겨 HMR이 깨진다.
  - 같은 이유로 기능 폴더의 `ShortKey.jsx`에서는 `info`만 import한다.
- 하위 컴포넌트가 3개 이상이면 `components` 폴더에 모으고, 그 컴포넌트만 쓰는 훅, 스타일, 상수도 함께 둔다. 화면과 무관한 함수와 클래스를 폴더로 묶을 때는 `func`를 쓴다.

## 상태와 저장

- 저장할 설정은 `state.storage`에, 화면 제어용 상태는 그 바깥에 둔다.
- `storage`를 바꾸는 리듀서는 이름을 `$`로 시작한다. `$` 액션만 저장되고 다른 탭에 전파된다. 반대로 `storage`를 바꾸지 않는 리듀서에는 `$`를 붙이지 않는다.
- `$` 액션은 다른 탭에서도 그대로 실행된다. payload는 직렬화 가능한 값만 쓰고, 리듀서에서 DOM이나 현재 탭의 정보를 읽지 않는다.
- 초기값은 `createConfigSlice`가 읽는다. 직접 읽을 때는 `getValue(info.id, defaultStorage)`를 쓴다. 기본값은 최상위 키만 병합된다.
- 최상위 키 추가는 `defaultStorage`만 고치면 된다.
- 기존 데이터의 구조나 의미를 바꾸면 `version`을 올리고 `migrations`에 한 단계 올리는 변환과 배포할 버전(`since`)을 추가한다.
  - 변환 함수는 저장소를 직접 읽거나 쓰지 않는다.
  - 정식 배포하지 않은 단계가 이어지면 `from`과 `to`로 묶어 한 단계로 합친다. 나이틀리로 배포한 중간 버전도 변환할 수 있어야 한다.
- 다음 경우에는 그 단계의 `sources`에 원래 키를 적는다. 예시는 `Site/Mute/slice.jsx`, `core/ShortKey/slice.jsx`.
  - 모듈 id를 바꿀 때
  - 기능을 합치거나 나눌 때
  - 다른 모듈의 설정을 가져올 때
- `sources`로 옮긴 값은 원래 모듈의 `migrations`에서 지우거나 바꾸지 않고 `store/sync/removed.jsx`에만 적는다.
- `since`가 `constants/version.jsx`의 `MIN_SUPPORTED_VERSION` 이하인 변환은 제거한다.
  - 이 값은 사용자가 정하며, 마이너 버전을 배포하기 전에 약 3개월 전의 버전으로 올릴지 제안한다.
- 모듈이나 저장하던 설정을 제거하거나 id를 바꾸면 `store/sync/removed.jsx`에 적는다. 적지 않으면 데이터 정리에서 지워지지 않는다.

## 한시 코드

- 이동 안내나 이전 버전 호환처럼 나중에 걷어낼 코드에는 `// @temporary 버전 이름`을 적는다. 버전은 그 코드를 처음 배포할 정식 버전이다.
  - 여러 곳에 걸치면 모든 위치에 같은 이름으로 적는다.
  - 설정 변환은 `since`로 관리하므로 적지 않는다.
- 버전이 `MIN_SUPPORTED_VERSION` 이하가 되면 제거한다. 남아 있으면 `pnpm run minor`가 중단된다.

## 캐시(IndexedDB)

- 이미지처럼 크고 다시 만들 수 있는 데이터는 `store/cache`의 `createCache(info.id)`로 저장한다. `indexedDB`를 직접 열지 않는다.
- 캐시는 브라우저가 지울 수 있고 설정 내보내기에 포함되지 않는다. 잃으면 안 되는 값은 `state.storage`에 둔다.
- `get`은 값이 없거나 실패하면 `undefined`, `set`은 실패하면 `false`를 준다. 캐시가 없어도 기능이 동작해야 한다.
- 캐시는 탭끼리 공유되지만 변경을 알리지 않는다. 다른 탭에 알려야 하는 값은 `$` 액션으로 보낸다.
- 모듈은 더 이상 쓰지 않는 자기 캐시를 직접 지운다.
- 값의 구조를 바꾸면 키에 버전을 붙이고(`v2:키`) 이전 키를 지운다. DB 버전은 올리지 않는다.

## 사이트 연동

- 여러 곳에서 쓰는 선택자는 `constants/selector.jsx`에 두고 재사용한다.
- 사이트 DOM은 `useLoadChecker(선택자)`로 로드를 확인한 뒤 다룬다.
- 게시판이나 댓글이 갱신되면 `EVENT_BOARD_REFRESH`, `EVENT_COMMENT_REFRESH`가 발생한다. 해당 DOM을 고치는 기능은 이 이벤트에서 다시 적용한다.
- 이벤트 리스너, 옵저버, 웹소켓 구독은 effect 정리 함수에서 해제한다.
- 이용자 식별은 `func/user`의 `ArcaUser`, 채널과 게시물 정보는 `useContent`를 쓴다.
- GM API는 `$`에서 import한다. `@grant`는 빌드할 때 자동으로 추가된다.
- 외부 요청은 `func/http`의 `request`를 쓰고, 새 도메인은 `userscript.meta.js`의 `connect`에 추가한다.
- 이미지 주소의 `expires`와 `key`는 파일 경로마다 한 쌍으로 발급된다.
  - 표시용, 원본, 썸네일은 경로와 `key`가 서로 다를 수 있으므로 섞어 쓰지 않는다.
  - 게시물 이미지는 약 60분 뒤 만료되어 410을 받는다. 이미지를 받을 때는 `func/download`의 `downloadBlob`에 `func/imageUrl`의 `createUrlRefresher`를 연결한다.
- 게시물, 댓글, 디코딩 결과 등 외부에서 온 문자열을 `innerHTML`로 넣지 않는다. 텍스트로 넣거나, 요소가 필요하면 `createElement`와 `textContent`로 만든다. 예시는 `Article/Base64/func/replaceText.jsx`.

## 공지

- 공지는 관리자가 서버의 관리 화면에서 직접 보낸다. 에이전트는 보내지 않고 문구만 제안한다.
- 형식을 바꾸면 `system/Announcement/func/notice.jsx`를 고치고, 서버의 형식 검사도 맞춰야 한다고 보고와 PR 설명에 적는다.

## 사용 통계

- 동의한 이용자가 익명으로 보내는 항목은 `createConfigSlice`의 `stats` 옵션에 적는다. 형식은 그 함수의 주석을 따르고, 사용 기록은 `ContextMenuItem`의 `usage`나 `store/usage`의 `markUsed`로 남긴다.
- 항목을 추가하거나 바꾸기 전에 사용자에게 확인받는다. 이용자가 입력한 값, 개수, 횟수, 시각, 대상은 보내지 않는다.
- 배포한 항목의 키는 바꾸거나 다른 의미로 다시 쓰지 않는다.
- 항목을 바꾸면 서버의 형식 검사와 통계 이름표도 맞춰야 한다고 보고와 PR 설명에 적는다.
- 빌드본은 실제 서버로 보내므로 확인할 때 '보내기'에 동의하지 않는다.

## 확인

- 자동 테스트는 없다. 수정 후 린트, 포맷 검사, 빌드를 통과시킨다.
- 동작이 바뀌는 수정은 실제 사이트에서 직접 확인한다.
- 확인한 화면과 결과, 확인하지 못한 동작을 보고에 적는다.

### 확인 도구

- 에이전트는 `pnpm exec vite --no-open`으로 서버를 켜고 `node tools/inspect/run.js <확인 스크립트>`로 확인한다.
  - 사용법은 `tools/inspect/run.js` 상단 주석을 따른다.
  - 확인 도구는 같은 폴더에서 켠 서버를 스스로 찾으므로 포트를 지정하지 않는다.
- 확인 스크립트는 `.inspect`에 만들고 커밋하지 않는다.
- 켠 서버는 확인이 끝나면 끈다. 다른 폴더의 서버는 다른 세션이 쓰는 것일 수 있으니 끄지 않는다.
- 게시물 화면은 확인용 게시물에서 먼저 확인한다. 확인 스크립트에서 `articles.comment`, `media`, `text`, `special`로 연다.
  - 주소는 `tools/inspect/.env`에만 적고 코드, 문서, 커밋 메시지에 적지 않는다. 워크트리에 `.env`가 없으면 원래 폴더에서 복사한다.
  - 필요한 데이터가 없으면 `tools/fixture`에 추가하고, 게시물 수정은 사용자에게 확인받는다.

### 브라우저

- 기본은 Chrome에서만 확인한다.
- Firefox 확인(`--firefox`)은 수정한 줄이 다음을 직접 바꿀 때만 추가하고, 그 이유를 보고에 한 줄로 적는다.
  - CSS
  - 클립보드
  - 단축키
  - 브라우저별로 동작이 다르다고 알려진 API

### 전용 프로필

- `--login`과 `--tampermonkey`는 사람이 준비한 전용 프로필을 쓴다. 다음 경우에만 쓴다.
  - `--login`: 로그인해야 보이는 화면을 확인할 때
  - `--tampermonkey`: GM API 사용, `userscript.meta.js`, `system/SingleInstance`, `store/storage`를 바꿨을 때. `pnpm run build`로 빌드한 뒤 추가로 실행한다.
- 전용 프로필은 지우거나 복사하지 않는다.
- 로그인한 화면을 저장하거나 출력할 때는 계정 이름, 알림, 쪽지 같은 개인 정보가 보고에 들어가지 않게 한다.

### 로그인 준비(`--login`이 필요할 때)

1. 구현을 시작할 때 한 번 실행해 로그인 상태를 확인한다. 로그인은 브라우저마다 마지막 접속 후 24시간 동안만 유지된다.
2. 풀렸거나 프로필이 없으면 `node tools/inspect/setup.js`(Firefox는 `--firefox`)로 창을 띄우고 사용자에게 로그인을 부탁한다. 직접 로그인하지 않는다.
3. 기다리는 동안 다른 작업을 이어간다.

로그인을 유지하려고 주기적으로 접속하지 않는다.

## 변경사항 작성

- 이용자가 체감하는 변경은 `CHANGELOG.md`의 `## {next}` 아래에 초안을 쓰고, 보고에 문구를 적어 사용자의 검토를 받는다.
  - 수정 요청을 반영한 보고에는 그 수정으로 추가하거나 바꾼 문구만 적는다.
  - 머지를 요청받으면 머지하기 전에 작업 브랜치에서 추가하거나 바꾼 문구의 전문을 분류 제목과 함께 보여주고, 승인받은 뒤 머지한다.
- 이미지는 `docs/changelog/_next`에 두고 상대 경로로 넣는다.
- `{next}`와 `_next` 폴더는 버전 명령이 실제 버전으로 바꾸므로 직접 고치지 않는다.
- `release`에서는 `{next}`와 `_next` 대신 배포할 버전의 제목과 폴더(`## 4.1.0`, `docs/changelog/4.1.0`)에 적는다. 아직 정식 배포되지 않은 기능의 수정은 적지 않는다.

### 분류

고친 문제나 바꾼 동작이 직전 정식 버전(`master`)에도 있는지 먼저 확인한다. 파일에는 표의 순서대로 `### 분류` 제목 아래에 적고, 항목이 없는 분류는 생략한다.

| 분류 | 내용 | 형식 |
| --- | --- | --- |
| `주요 변경사항` | 화면에 보이는 추가·변경 | `#### 기능 이름` 아래에 `- 설명` |
| `기타 변경점` | 기능 제거와 나머지 | `- [기능 이름] 설명` |
| `오류 수정` | 잘못된 동작을 고친 것 | `- [기능 이름] 설명` |
| `나이틀리 변경 내역` | 아직 정식 배포되지 않은 기능의 수정 | 커밋 제목 그대로 `- [모듈명] 설명` |

- 이용자에게 행동을 안내하거나 권하는 문구는 `주요 변경사항`에만 쓸 수 있다. `기타 변경점`과 `오류 수정`에는 무엇이 바뀌었는지만 적는다.

### 나이틀리 변경 내역

- 나이틀리 이용자에게만 보여주는 목록이며, 버전 명령이 정식 버전에서 지운다.
- 아직 정식 배포되지 않은 기능의 수정은 여기에만 적고, 문구를 검토받지 않는다.
- 그 수정으로 `주요 변경사항` 등에 이미 적은 설명이 실제 동작과 달라졌으면 그 설명을 고친다.

## 커밋과 배포

- 커밋 메시지: `[모듈명] 한국어 설명` (예: `[ShortKey] 게시물 에디터에서 기본 동작이 막히는 문제 수정`)
  - 여러 모듈을 함께 수정했으면 모듈명을 모두 나열하지 않고 `[모듈명 외 N건]`으로 쓴다. 모듈명은 변경의 중심이 되는 모듈 하나를 적고, N은 그 모듈을 뺀 나머지 모듈 수다(예: 모듈 6개를 수정했으면 `[Mute 외 5건] 겹치거나 필요 없는 설정 정리`).
- 버전 명령은 사용자가 요청할 때만 실행하고, `package.json`의 버전을 직접 고치지 않는다. 푸시는 하지 않으므로 실행만으로 배포되지 않는다.
  - `pnpm run fix`(패치): `hotfix`에서 실행한다. 버전을 커밋해 `master`와 `develop`에 머지하고 `hotfix`를 삭제한다.
  - `pnpm run minor`(마이너 준비): `develop`에서 실행한다. 버전을 커밋하고 `release`를 만든다.
  - `pnpm run release`(마이너 배포): `release`에서 실행한다. `master`와 `develop`에 머지하고 `release`를 삭제한다. 실행하기 전에 `pnpm run build:release`로 만든 빌드를 확인한다.
- `develop`에 푸시하면 나이틀리가, `master`에 푸시했을 때 `package.json` 버전의 태그가 아직 없으면 정식 버전이 공개 배포된다. 두 브랜치에 푸시하기 전에 사용자에게 확인받는다.
- 나이틀리 버전은 `다음 마이너.nightly.빌드 시각(한국 시간)`으로 빌드할 때 정해진다. 패치를 배포해도 앞자리는 바뀌지 않고, `pnpm run minor`를 실행하면 그다음 마이너로 올라간다.

/**
 * 색 변수의 이름과 분류. 사이트 CSS에서 쓰이는 곳을 확인한 것만 이름을 붙인다.
 * 여기에 없는 변수는 '기타 사이트 색상'에 변수명으로 보여 준다.
 */

// 확인창(microModal) 버튼은 종류, 부분, 상태의 조합이다.
const BUTTONS = {
  default: '기본',
  primary: '주',
  secondary: '보조',
  danger: '위험',
  warning: '경고',
  opposite: '반전',
};
const PARTS = { bg: '배경', bd: '테두리', text: '글자', outline: '외곽 강조' };
const STATES = {
  '': '',
  __hover: ' · 마우스 올림',
  __focus: ' · 선택',
  __pressed: ' · 누름',
  __disabled: ' · 비활성',
};

const modalButtons = Object.fromEntries(
  Object.entries(BUTTONS).flatMap(([button, buttonName]) =>
    Object.entries(PARTS).flatMap(([part, partName]) =>
      Object.entries(STATES)
        // 외곽 강조는 선택 상태에만 있다.
        .filter(([state]) => part !== 'outline' || state === '__focus')
        .map(([state, stateName]) => [
          `modal-${part}-${button}${state}`,
          `${buttonName} 버튼 ${partName}${stateName}`,
        ]),
    ),
  ),
);

const groups = {
  '배경 및 외곽선': {
    'bg-navbar': '상단 네비게이션 바',
    'bg-body': '사이트 배경',
    'bg-main': '컨텐츠 영역 배경',
    'bg-footer': '최하단 푸터',
    'bd-navbar': '상단 네비게이션 바 경계선',
    'bd-outer': '외부 경계선',
    'bd-inner': '내부 경계선',
    'bg-focus': '게시물 포커스',
    'bd-footer': '푸터 경계선',
    'bg-table': '표·상자 배경',
    'bd-table': '본문 옵션 표 경계선',
  },
  '세부 요소': {
    'bg-dropdown': '드롭다운 메뉴',
    'bg-input': '입력칸',
    text: '텍스트(기본)',
    'article-visited': '조회한 게시물',
    'text-muted': '비활성화',
    link: '링크',
    'board-category': '글머리 배경',
    'board-category-text': '글머리 텍스트',
    'user-icon-fixed': '고정닉',
    'user-icon-public': '반고정닉',
    'bd-btn-hover': '버튼 포커스',
    'bg-highlight': '새 댓글 강조',
    'bg-highlight-user': '게시물 작성자 강조',
    'bg-link-card': '댓글 링크 카드',
    'bg-link-card-thumbnail': '댓글 링크 카드 빈 섬네일',
    'bg-link-card-focus': '댓글 링크 카드 포커스',
    'bd-input': '입력칸 테두리',
    'bg-dialog': '대화창 배경',
    'primary-theme': '주 버튼·강조색',
    'bg-badge': '배지 배경',
    'bd-badge_onlyblack': '배지 테두리',
    'bd-blackonly-outer': '화면 설정창 테두리',
  },
  게시판: {
    'board-title-text': '채널 설명·게시물 정보',
    'senkawa-green': '현재 페이지·선택한 글머리',
    'bg-best': '핫딜 가격 글자',
    'checkbox-label-text': '종료된 핫딜 제목',
    'bg-badge-deal-live': '진행 중 핫딜 배지',
    'board-hybrid-badge-text-color': '혼합형 목록 글머리',
    'board-hybrid-split-line': '혼합형 목록 구분선',
    'channel-shortcut-icon-background': '글자 채널 아이콘 배경',
    'checkbox-label-border': '채널 관리 선택칸 테두리',
    'checkbox-label-focus': '채널 관리 선택칸 강조',
  },
  채널위키: {
    'link-broken': '문서가 없는 링크·삭제 버튼',
    'bg-text-highlight': '검색 결과',
    'text-opposite': '텍스트(반전)',
    'wiki-point-color': '인용문 왼쪽 선',
  },
  '알림 및 중계': {
    notification: '새 알림 점',
    'relay-card': '중계 카드 테두리·글자',
    'bg-relay-label': '중계 표시 배지',
    'bg-relay-chat': '중계 채팅창 배경',
    'bg-relay-list-head': '중계 채팅 상단·입력 영역',
    'text-relay-count': '중계 인원수·종료 글자',
  },
  아카콘: {
    'arcacon-primary': '아카콘 개수',
    'bg-arcacon-hover': '아카콘 배경 · 마우스 올림',
    'bd-arcacon-hover': '아카콘 테두리 · 마우스 올림',
    'bg-arcacon-status': '아카콘 상태 표시',
    'bd-btn': '아카콘 화면 버튼 테두리',
    'bd-conpicker-outer': '선택창 테두리',
    'bd-conpicker-inner': '선택창 제목 아래 선',
    'bg-conpicker-meta': '선택창 제목·옆 목록 배경',
    'bg-conpicker-content': '선택창 목록 배경',
    'bg-conpicker-closebtn': '선택창 닫기 버튼',
    'bg-conpicker-con-thumbnail-1': '선택창 아카콘 빈칸 1',
    'bg-conpicker-con-thumbnail-2': '선택창 아카콘 빈칸 2',
    'bg-conpicker-con-thumbnail-3': '선택창 아카콘 빈칸 3',
    'bg-conpicker-package-thumbnail__hover': '선택창 묶음 · 마우스 올림',
    'bg-conpicker-package-thumbnail__selected': '선택창 묶음 · 선택',
    'bg-conpicker-retrybtn': '선택창 다시 시도 버튼',
  },
  확인창: {
    'modal-bg': '확인창 배경',
    'modal-bd': '확인창 테두리',
    'modal-text-content': '확인창 본문 글자',
    'model-text-link': '확인창 링크 버튼',
    ...modalButtons,
  },
  '로그인 화면': {
    'bg-login': '화면 배경',
    'bg-login-window': '로그인 창 배경',
    'text-login-heading': '제목 글자',
    'text-login-label': '안내·항목 글자',
    'text-login-link': '링크',
    'bg-login-input': '입력칸 배경',
    'bd-login-input': '입력칸 테두리',
    'bd-login-input__focus': '입력칸 테두리 · 선택',
    'bg-login-btn': '로그인 버튼',
    'bg-login-btn__hover': '로그인 버튼 · 마우스 올림',
    'text-login-submitBtn': '로그인 버튼 글자',
    'bg-login-2fa-btn': '2단계 인증 버튼',
    'bg-login-2fa-btn__hover': '2단계 인증 버튼 · 마우스 올림',
    'bg-login-username-block': '저장된 계정',
    'bg-login-username-block__hover': '저장된 계정 · 마우스 올림',
    'text-login-username-block-arrow': '저장된 계정 화살표',
    'text-login-otp': '계정 이름·인증 번호 글자',
    'bg-login-qrcode': 'QR 코드 배경',
    'bd-login-qrcode': 'QR 코드 테두리',
    'bd-login-u2f': '보안 키 아이콘 배경',
    'point-color': '로고·인증 아이콘',
  },
  '활동 기록': Object.fromEntries(
    [0, 1, 2, 3, 4, 5].map((level) => [
      `tile-pattern-${level}`,
      `활동 기록 칸 ${level}단계`,
    ]),
  ),
};

const OTHERS = '기타 사이트 색상';

/** 처음부터 펼쳐 두는 그룹 */
export const OPEN_GROUPS = ['배경 및 외곽선', '세부 요소'];

// 바꿀 일이 드물어 목록에서 숨기는 색. 요소 선택으로는 바꿀 수 있다.
// 배경색은 글자색만 바꿨을 때 글자가 안 보일 수 있으므로 되도록 숨기지 않는다.
const HIDDEN = new Set([
  ...Object.keys(modalButtons),
  ...Object.keys(groups['로그인 화면']),
  ...Object.keys(groups['활동 기록']),
  'arcacon-primary',
  'bg-arcacon-status',
  'bd-btn',
  'bg-conpicker-closebtn',
  'bg-conpicker-con-thumbnail-1',
  'bg-conpicker-con-thumbnail-2',
  'bg-conpicker-con-thumbnail-3',
  'bg-conpicker-retrybtn',
  'relay-card',
  'bg-relay-label',
  'text-relay-count',
  'checkbox-label-border',
  'checkbox-label-focus',
  'bd-opposite',
  'bd-blackonly-outer',
]);

export const labels = Object.assign({}, ...Object.values(groups));

/**
 * 사이트에 있는 색을 그룹으로 묶습니다. 사이트가 쓰지 않는 색과 HIDDEN의 색은
 * 빼지만, 이미 바꾼 색은 초기화할 수 있게 남깁니다.
 * @param {import('../func/siteColors').SiteColors} siteColors
 * @param {Object<string, string>} colors  사용자가 바꾼 색
 * @param {string} query  그룹 이름, 색 이름, 변수명 검색어
 * @return {{title: string, keys: string[]}[]}
 */
export function groupColors({ names, uses }, colors, query = '') {
  const word = query.trim().toLowerCase();
  const shown = new Set(
    names.filter(
      (key) =>
        Object.hasOwn(colors, key) || (uses.get(key) && !HIDDEN.has(key)),
    ),
  );
  const hit = (title) => (key) =>
    shown.has(key) &&
    `${title} ${key} ${labels[key] ?? ''}`.toLowerCase().includes(word);

  return [
    ...Object.entries(groups).map(([title, names]) => ({
      title,
      keys: Object.keys(names).filter(hit(title)),
    })),
    {
      title: OTHERS,
      keys: names.filter(
        (key) => !Object.hasOwn(labels, key) && hit(OTHERS)(key),
      ),
    },
  ].filter(({ keys }) => keys.length > 0);
}

/**
 * body가 생길 때까지 뒤의 모듈 실행을 미룬다. 시작할 때 body나 head, html이 없을 수 있고,
 * 라이브러리(emotion 등)도 모듈을 읽을 때 head를 쓰므로 앱을 렌더링할 때만 기다리면 늦다.
 * 한 파일로 묶은 빌드에서만 미뤄지며, 개발 서버는 vite.config.js에서 run-at을 바꿔 맞춘다.
 * src/index.jsx의 첫 번째 import여야 하며, 다른 앱 코드를 import하지 않는다.
 * 동적 import를 쓰면 빌드 형식이 바뀌므로 쓰지 않는다.
 */

// 늦게 주입됐으면 body가 이미 있다. Tampermonkey 설정값은 GM_info로 알 수 없다.
export const startedLate = !!document.body;

if (!startedLate) {
  await new Promise((resolve) => {
    const observer = new MutationObserver(() => {
      if (!document.body) return;
      observer.disconnect();
      resolve();
    });
    // documentElement가 아직 없을 수 있어 document를 감시한다.
    observer.observe(document, { childList: true, subtree: true });
  });
}

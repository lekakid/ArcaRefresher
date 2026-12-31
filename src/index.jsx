// document-start에서 실행되므로, 다른 모듈이 DOM을 쓰기 전에 body를 기다리도록 항상 첫 번째 import로 둔다.
import 'core/StartTiming/start';
// 다른 모듈의 부작용보다 먼저 실행되도록 항상 두 번째 import로 둔다.
import 'system/SingleInstance/lock';
import { unsafeWindow } from '$';
import { createRoot } from 'react-dom/client';
import { skipKeyBlock } from 'core/ShortKey/useArcaShortKeyBlocker';
import App from './App';

/**
 * userscript의 격리된 window.console은 defineProperties로 재정의할 수 없는걸로 보임
 * unsafeWindow의 console을 가져와서 React Error Trace가 대체되지 않는 문제를 해결함
 */
window.console = unsafeWindow.console;

const appContainer = document.createElement('div');
document.body.append(appContainer);
const root = skipKeyBlock(() => createRoot(appContainer));
root.render(<App />);

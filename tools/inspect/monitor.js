/**
 * 검수 창을 띄울 모니터를 찾는다. 모니터 목록은 Windows에서만 읽을 수 있다.
 */
import { execFileSync } from 'node:child_process';

const LIST_SCREENS = `
Add-Type -AssemblyName System.Windows.Forms
[System.Windows.Forms.Screen]::AllScreens | ForEach-Object {
  "$($_.Primary) $($_.WorkingArea.X) $($_.WorkingArea.Y)"
}`;

/**
 * 번호에 해당하는 모니터의 작업 영역 왼쪽 위 좌표. 번호가 없으면 undefined
 *
 * Windows의 장치 이름(DISPLAY1 등)은 화면 배치와 무관하므로
 * 주 모니터를 1번으로, 나머지를 왼쪽부터 매긴다.
 */
export function findMonitor(value) {
  if (!value) return undefined;
  if (process.platform !== 'win32') {
    console.warn('INSPECT_MONITOR는 Windows에서만 쓸 수 있어 무시합니다.');
    return undefined;
  }
  const monitors = execFileSync(
    'powershell.exe',
    ['-NoProfile', '-Command', LIST_SCREENS],
    { encoding: 'utf8', windowsHide: true },
  )
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const [primary, x, y] = line.split(' ');
      return { primary: primary === 'True', x: Number(x), y: Number(y) };
    })
    .sort((a, b) => b.primary - a.primary || a.x - b.x || a.y - b.y);

  const monitor = monitors[Number(value) - 1];
  if (!monitor) {
    throw new Error(
      `INSPECT_MONITOR=${value}에 해당하는 모니터가 없습니다. 1~${monitors.length} 중에서 고르세요.`,
    );
  }
  return monitor;
}

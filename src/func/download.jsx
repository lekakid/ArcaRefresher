// OPFS 안의 전용 임시 디렉터리
const TEMP_DIR_NAME = 'ArcaRefresher-download';
// object URL과 임시 파일을 해제하기까지의 대기 시간
const RELEASE_DELAY = 5 * 60 * 1000;
// 이보다 오래된 임시 파일은 이전 실행에서 남은 것으로 본다.
const STALE_AGE = 60 * 60 * 1000;

/**
 * Blob을 파일로 저장한다.
 * @param {Blob} blob 저장할 데이터
 * @param {string} fileName 저장할 파일 이름
 */
export function saveBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();

  // 바로 해제하면 다운로드가 깨질 수 있다.
  setTimeout(() => URL.revokeObjectURL(url), RELEASE_DELAY);
}

async function removeTempFile(dir, name) {
  try {
    await dir.removeEntry(name);
  } catch {
    // 삭제하지 못한 파일은 다음 저장 때 다시 정리한다.
  }
}

async function removeStaleFiles(dir) {
  try {
    for await (const [name, handle] of dir.entries()) {
      try {
        const { lastModified } = await handle.getFile();
        if (Date.now() - lastModified > STALE_AGE) {
          await removeTempFile(dir, name);
        }
      } catch {
        // 읽을 수 없는 항목은 건너뛴다.
      }
    }
  } catch {
    // 정리에 실패해도 저장은 계속한다.
  }
}

// OPFS를 쓸 수 없으면 null을 반환한다. 스트림은 건드리지 않는다.
async function createTempFile() {
  let dir;
  let name;
  try {
    const root = await navigator.storage.getDirectory();
    dir = await root.getDirectoryHandle(TEMP_DIR_NAME, { create: true });
    await removeStaleFiles(dir);

    name = crypto.randomUUID();
    const handle = await dir.getFileHandle(name, { create: true });
    const writable = await handle.createWritable();

    return { dir, name, handle, writable };
  } catch (error) {
    console.warn('[download] 임시 파일을 만들지 못했습니다.', error);
    if (name) await removeTempFile(dir, name);

    return null;
  }
}

/**
 * 스트림을 OPFS 임시 파일에 모은 뒤 파일로 저장한다.
 * OPFS를 쓸 수 없으면 메모리에 모아 저장한다.
 * @param {ReadableStream} stream 저장할 데이터
 * @param {string} fileName 저장할 파일 이름
 * @returns {Promise<void>} 저장을 시작하면 이행한다.
 */
export async function saveStream(stream, fileName) {
  const temp = await createTempFile();
  if (!temp) {
    saveBlob(await new Response(stream).blob(), fileName);
    return;
  }

  const { dir, name, handle, writable } = temp;
  try {
    await stream.pipeTo(writable);
    saveBlob(await handle.getFile(), fileName);
  } catch (error) {
    await removeTempFile(dir, name);
    throw error;
  }

  // 브라우저가 복사를 끝낸 시점을 알 수 없어 일정 시간 뒤에 삭제한다.
  setTimeout(() => removeTempFile(dir, name), RELEASE_DELAY);
}

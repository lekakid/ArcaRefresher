export async function convertToPng(blob) {
  if (blob?.type === 'image/png') return blob;

  const canvas = document.createElement('canvas');
  const canvasContext = canvas.getContext('2d');

  const url = URL.createObjectURL(blob);
  const result = await new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      canvasContext.drawImage(img, 0, 0);
      canvas.toBlob((b) =>
        b ? resolve(b) : reject(new Error('PNG 변환 실패')),
      );
    };
    img.onerror = () => reject(new Error('이미지 디코딩 실패'));
    img.src = url;
  }).finally(() => {
    URL.revokeObjectURL(url);
    canvas.remove();
  });

  return result;
}

// 디코딩이 끝나지 않는 경우를 막는 시간 제한
const DECODE_TIMEOUT = 15 * 1000;

/**
 * 이미지나 영상(첫 장면)을 긴 변이 maxSize 이하인 WebP로 바꾼다. 확대하지 않는다.
 * WebP를 만들지 못하는 브라우저는 브라우저가 정한 형식(PNG)으로 만든다.
 * @param {Blob} blob
 * @param {number} [maxSize]
 * @returns {Promise<Blob>}
 * @throws {Error} 디코딩이나 변환에 실패한 경우
 */
export async function createThumbnail(blob, maxSize = 960) {
  const isVideo = blob.type.startsWith('video/');
  const element = document.createElement(isVideo ? 'video' : 'img');
  const url = URL.createObjectURL(blob);
  let timer;

  try {
    await new Promise((resolve, reject) => {
      timer = setTimeout(
        () => reject(new Error('디코딩 시간 초과')),
        DECODE_TIMEOUT,
      );
      element.onerror = () => reject(new Error('디코딩 실패'));
      if (isVideo) {
        element.muted = true;
        element.playsInline = true;
        element.preload = 'auto';
        element.onloadeddata = resolve;
      } else {
        element.onload = resolve;
      }
      element.src = url;
    });

    const width = isVideo ? element.videoWidth : element.naturalWidth;
    const height = isVideo ? element.videoHeight : element.naturalHeight;
    const scale = Math.min(1, maxSize / Math.max(width, height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    canvas
      .getContext('2d')
      .drawImage(element, 0, 0, canvas.width, canvas.height);

    return await new Promise((resolve, reject) => {
      canvas.toBlob(
        (result) =>
          result ? resolve(result) : reject(new Error('미리보기 변환 실패')),
        'image/webp',
        0.8,
      );
    });
  } finally {
    clearTimeout(timer);
    element.onerror = null;
    element.removeAttribute('src');
    if (isVideo) element.load();
    URL.revokeObjectURL(url);
  }
}

/**
 * 이미지를 긴 변이 maxSize 이하인 JPEG로 바꾼다. 확대하지 않으며 투명한 곳은 흰색으로 채운다.
 * @param {Blob} blob
 * @param {number} [maxSize]
 * @param {number} [quality]
 * @returns {Promise<Blob>}
 * @throws {Error} 디코딩이나 변환에 실패한 경우
 */
export async function convertToJpeg(blob, maxSize = 2048, quality = 0.9) {
  const url = URL.createObjectURL(blob);

  try {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error('이미지 디코딩 실패'));
      img.src = url;
    });

    const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const context = canvas.getContext('2d');
    // JPEG는 투명도가 없어 채우지 않으면 검게 나온다.
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(img, 0, 0, canvas.width, canvas.height);

    return await new Promise((resolve, reject) => {
      canvas.toBlob(
        (result) =>
          result ? resolve(result) : reject(new Error('JPEG 변환 실패')),
        'image/jpeg',
        quality,
      );
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

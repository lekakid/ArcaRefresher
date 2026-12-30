import { releaseDocument } from 'func/dom';
import { request } from 'func/http';
import { convertToJpeg, convertToPng } from 'func/image';

const TIMEOUT = 30 * 1000;

/** message를 사용자에게 그대로 보여주는 오류 */
export class SearchError extends Error {}

const isSuccess = (status) => status >= 200 && status < 300;

/**
 * 검색에 쓸 이미지의 절대 주소를 만든다.
 * @param {HTMLImageElement} target
 * @param {boolean} searchBySource 원본 이미지의 주소를 만들지 여부
 * @returns {string|null}
 */
export function getImageUrl(target, searchBySource) {
  const { src, originalurl } = target.dataset;
  const base = src || target.src;
  const address = (searchBySource && originalurl) || base;
  if (!address) return null;

  // data-* 값은 프로토콜이 없을 수 있다.
  const url = new URL(address, window.location.origin);
  if (searchBySource && !originalurl) url.searchParams.set('type', 'orig');
  return url.href;
}

async function fetchPng(imageUrl) {
  let response;
  try {
    response = await request(imageUrl, {
      responseType: 'blob',
      timeout: TIMEOUT,
    });
  } catch (error) {
    throw new SearchError('이미지를 받지 못했습니다.', { cause: error });
  }

  const { status } = response;
  if (status === 410) {
    throw new SearchError(
      '이미지 주소가 만료됐습니다. 페이지를 새로고침한 뒤 다시 시도해 주세요.',
    );
  }
  if (!isSuccess(status)) {
    throw new SearchError(`이미지를 받지 못했습니다. (HTTP ${status})`);
  }

  try {
    return await convertToPng(response.response);
  } catch (error) {
    throw new SearchError('이미지를 변환하지 못했습니다.', { cause: error });
  }
}

async function shrink(blob) {
  try {
    return await convertToJpeg(blob);
  } catch (error) {
    throw new SearchError('이미지를 변환하지 못했습니다.', { cause: error });
  }
}

/**
 * 업로드할 파일을 만드는 함수를 만든다. 여러 사이트가 함께 써도 이미지는 한 번만 받는다.
 * @param {string} imageUrl
 * @returns {(limit: number) => Promise<File>} limit은 사이트의 용량 제한(바이트)
 */
export function createFileLoader(imageUrl) {
  let png;
  let jpeg;

  return async (limit) => {
    png ??= fetchPng(imageUrl);
    let blob = await png;
    if (blob.size > limit) {
      jpeg ??= shrink(blob);
      blob = await jpeg;
    }
    if (blob.size > limit) {
      throw new SearchError(
        `업로드 용량 제한(${limit / 1024 / 1024}MB)을 초과했습니다.`,
      );
    }

    const { type } = blob;
    const ext = type === 'image/jpeg' ? 'jpg' : 'png';
    return new File([blob], `image.${ext}`, { type });
  };
}

/**
 * 검색 사이트의 양식을 가져와 파일이나 주소를 채운 뒤 새 창으로 제출한다.
 */
export async function openWithForm(
  searchUrl,
  { inputSelector = 'input', imageUrl, file },
) {
  const targetUrl = new URL(searchUrl);

  // 사이트 검색 input 추출
  let page;
  try {
    page = await request(targetUrl.origin, {
      responseType: 'document',
      timeout: TIMEOUT,
    });
  } catch (error) {
    throw new SearchError('사이트에 연결하지 못했습니다.', { cause: error });
  }

  const { status, response } = page;
  releaseDocument(response);
  if (!isSuccess(status)) {
    throw new SearchError(`사이트가 요청을 거부했습니다. (HTTP ${status})`);
  }

  const inputList = [...response.querySelectorAll(inputSelector)];
  const requiredType = file ? 'file' : 'url';
  if (!inputList.some((input) => input.type === requiredType)) {
    throw new SearchError('검색 양식을 찾지 못했습니다.');
  }

  // 폼 생성
  const form = document.createElement('form');
  form.style.position = 'absolute';
  form.style.left = '-9999px';

  // 전송 설정
  form.method = 'POST';
  form.action = targetUrl;
  form.enctype = 'multipart/form-data';
  form.target = '_blank';

  for (const input of inputList) {
    // 파일 첨부
    if (file && input.type === 'file') {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(file);
      input.files = dataTransfer.files;
    }

    // URL 입력
    if (imageUrl && input.type === 'url') {
      input.value = imageUrl;
    }

    form.append(input);
  }

  document.body.append(form);
  form.submit();
  form.remove();
}

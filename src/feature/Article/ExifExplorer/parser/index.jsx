import readContainer from './container';
import readExif from './exif';
import buildSections, { expand } from './prompt';
import { decodePixels, readStealth } from './stealth';

/**
 * 이미지 파일에서 EXIF와 AI 생성 정보를 읽는다. 알파 채널은 디코딩하지 않는다.
 * @param {Blob} blob
 * @returns {Promise<{
 *   format: 'webp'|'png'|'jpeg'|null,
 *   sections: object[],
 *   hasAi: boolean,
 *   hasAlpha: boolean,
 * }>}
 */
export async function parseMetadata(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const { format, exif, texts, hasAlpha } = await readContainer(bytes);
  const { sections, hasAi } = buildSections(texts, readExif(exif));

  return { format, sections, hasAi, hasAlpha };
}

/**
 * 알파 채널에 숨은 생성 정보를 읽는다.
 * @param {Blob} blob
 * @returns {Promise<object[]>} 숨은 정보가 없으면 빈 배열
 */
export async function parseHidden(blob) {
  const text = await readStealth(await decodePixels(blob));
  if (!text) return [];

  const exif = { tags: {}, userComments: [], hasGps: false };
  return buildSections(expand('숨은 정보', text), exif).sections;
}

import { GM_info } from '$';

import { request } from 'func/http';

import { compare } from './func';

const BASE_URL =
  'https://raw.githubusercontent.com/lekakid/ArcaRefresher/develop/';
const CHANGELOG_URL = `${BASE_URL}CHANGELOG.md`;

export async function fetchChangeLog() {
  const { status, responseText } = await request(CHANGELOG_URL, {
    timeout: 10 * 1000,
  });
  if (status !== 200) throw new Error(`HTTP ${status}`);
  return parseChangeLog(responseText);
}

// 저장소 안의 이미지만 허용한다. 그 밖의 주소면 null
function toImageUrl(path) {
  try {
    const { href } = new URL(path, BASE_URL);
    return href.startsWith(BASE_URL) ? href : null;
  } catch (_) {
    return null;
  }
}

/**
 * CHANGELOG.md를 버전, 분류, 내용으로 나눕니다.
 * 아직 배포하지 않은 '## {next}'의 version은 'next'입니다.
 * 내용은 소제목(####), 항목(-), 이미지, 문단이며 그 밖의 마크다운 문법은 글자로 둡니다.
 *
 * @param {string} text
 * @returns {{
 *   version: string,
 *   sections: {
 *     title: string,
 *     blocks: {type: ('heading'|'item'|'image'|'text'), text: string, src?: string}[],
 *   }[],
 * }[]}
 *  image의 text는 대체 문구
 */
export function parseChangeLog(text) {
  const result = [];
  let entry = null;
  let section = null;
  // 다음 줄이 이어질 수 있는 항목이나 문단
  let current = null;

  const addSection = (title) => {
    section = { title, blocks: [] };
    entry.sections.push(section);
  };
  const addBlock = (block) => {
    if (!section) addSection('');
    section.blocks.push(block);
  };

  text.split('\n').forEach((raw) => {
    const line = raw.trim();

    if (/^##\s/.test(line)) {
      const match = /^##\s+(?:v?(\d+\.\d+\.\d+)|\{(next)\})$/.exec(line);
      entry = match && { version: match[1] ?? match[2], sections: [] };
      section = null;
      current = null;
      if (entry) result.push(entry);
      return;
    }
    if (!entry) return;

    if (!line) {
      current = null;
      return;
    }
    if (/^###\s/.test(line)) {
      addSection(line.slice(3).trim());
      current = null;
      return;
    }
    if (/^####\s/.test(line)) {
      addBlock({ type: 'heading', text: line.slice(4).trim() });
      current = null;
      return;
    }

    const image = /^!\[([^\]]*)\]\(([^\s)]+)\)$/.exec(line);
    if (image) {
      const src = toImageUrl(image[2]);
      if (src) addBlock({ type: 'image', text: image[1], src });
      current = null;
      return;
    }

    if (/^-\s/.test(line)) {
      current = { type: 'item', text: line.slice(1).trim() };
      addBlock(current);
      return;
    }
    // 빈 줄 없이 이어진 줄은 같은 문단이다
    if (current) {
      current.text += ` ${line}`;
      return;
    }
    current = { type: 'text', text: line };
    addBlock(current);
  });

  return result;
}

// next 항목까지 보여줄 설치본인지 확인한다
export function isPreview() {
  return GM_info.script.version.includes('nightly') || import.meta.env.DEV;
}

/**
 * 파싱 결과에서 설치된 버전에 보여줄 것만 고릅니다.
 *
 * @param {ReturnType<typeof parseChangeLog>} list
 * @param {string} installed 설치된 버전
 * @param {boolean} includeNext 'next' 항목을 포함할지 여부
 */
export function pickChangeLog(list, installed, includeNext) {
  return list
    .filter(({ version }) =>
      version === 'next' ? includeNext : compare(version, installed).diff <= 0,
    )
    .map((entry) => ({
      ...entry,
      sections: entry.sections.filter(({ blocks }) => blocks.length > 0),
    }))
    .filter(({ sections }) => sections.length > 0);
}

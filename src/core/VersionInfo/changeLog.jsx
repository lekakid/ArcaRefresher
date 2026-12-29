import { request } from 'func/http';

import { compare } from './func';

const CHANGELOG_URL =
  'https://raw.githubusercontent.com/lekakid/ArcaRefresher/develop/CHANGELOG.md';

export async function fetchChangeLog() {
  const { status, responseText } = await request(CHANGELOG_URL, {
    timeout: 10 * 1000,
  });
  if (status !== 200) throw new Error(`HTTP ${status}`);
  return parseChangeLog(responseText);
}

/**
 * CHANGELOG.md를 버전, 분류, 항목으로 나눕니다.
 *
 * @param {string} text
 * @returns {{version: string, sections: {title: string, items: string[]}[]}[]}
 */
export function parseChangeLog(text) {
  const result = [];
  let entry = null;
  let section = null;

  text.split('\n').forEach((raw) => {
    const line = raw.trim();

    if (/^##\s/.test(line)) {
      const match = /^##\s+(?:v?(\d+\.\d+\.\d+)|(next))$/.exec(line);
      entry = match && { version: match[1] ?? match[2], sections: [] };
      section = null;
      if (entry) result.push(entry);
      return;
    }
    if (!entry) return;

    if (/^###\s/.test(line)) {
      section = { title: line.slice(3).trim(), items: [] };
      entry.sections.push(section);
      return;
    }
    if (/^-\s/.test(line)) {
      if (!section) {
        section = { title: '', items: [] };
        entry.sections.push(section);
      }
      section.items.push(line.slice(1).trim());
    }
  });

  return result;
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
      sections: entry.sections.filter(({ items }) => items.length > 0),
    }))
    .filter(({ sections }) => sections.length > 0);
}

// 보고를 만든다. 전송과 '보낼 내용' 창이 같은 함수를 써서 어긋나지 않게 한다.
import { GM_info } from '$';

import { isSaveBlocked } from 'store/storage';
import { getModules } from 'store/sync/registry';
import { readUsage } from 'store/usage';

import settingSyncInfo from '../../SettingSync/info';
import { readAuto } from '../../SettingSync/autoState';
import { FEATURE_ORDER } from '../constants';
import { getBrowser, getManager } from './environment';
import { isFirstOfMonth, isFirstOfWeek } from './schedule';

// 설정 동기화는 slice가 없어 여기서 항목을 만든다
const SETTING_SYNC = {
  id: settingSyncInfo.id,
  name: settingSyncInfo.name,
  stats: { set: { auto: '자동 동기화' } },
  storage: () => ({ auto: readAuto() !== null }),
};

const getOrder = (id) => {
  const index = FEATURE_ORDER.indexOf(id);
  return index === -1 ? FEATURE_ORDER.length : index;
};

// 통계에 넣는 모듈. 데이터가 호환되지 않아 저장이 막힌 모듈은 통째로 뺀다.
function getSources(state) {
  const modules = getModules()
    .filter(
      ({ id, stats }) => stats && state[id]?.storage && !isSaveBlocked(id),
    )
    .map((module) => ({ ...module, storage: () => state[module.id].storage }));

  return [...modules, SETTING_SYNC].sort(
    (a, b) => getOrder(a.id) - getOrder(b.id),
  );
}

// 값을 알 수 없으면 undefined
function readSet(definition, value) {
  if (!Array.isArray(definition)) {
    return typeof value === 'boolean' ? value : undefined;
  }
  const [, choices] = definition;
  return typeof value === 'string' && Object.hasOwn(choices, value)
    ? value
    : undefined;
}

function collectValues(sources, state, usage) {
  const values = {};

  sources.forEach(({ id, stats, storage: getStorage }) => {
    let storage;
    try {
      storage = getStorage();
    } catch (error) {
      console.warn(`[UsageStats] ${id}의 설정을 읽지 못함`, error);
      return;
    }

    Object.entries(stats.set ?? {}).forEach(([key, definition]) => {
      const value = readSet(definition, storage[key]);
      if (value !== undefined) values[`${id}.set.${key}`] = value;
    });
    Object.entries(stats.has ?? {}).forEach(([key, [, has]]) => {
      try {
        values[`${id}.has.${key}`] = !!has(storage, state);
      } catch (error) {
        console.warn(`[UsageStats] ${id}.${key}를 확인하지 못함`, error);
      }
    });
    if (!usage) return;

    Object.keys(stats.use ?? {}).forEach((key) => {
      values[`${id}.use.${key}`] = usage[`${id}.${key}`] === true;
    });
  });

  return values;
}

/**
 * 지금 보낸다면 보낼 내용. 번호(id)는 넣지 않습니다.
 * @param {Object} state   스토어 상태
 * @param {Object} record  func/record의 readRecord
 * @param {string} today   한국 날짜
 * @return {{payload: Object, weekly: Object, sentUsage: ?Object}}
 *   payload의 weekly는 그 주의 첫 보고에만 있습니다. weekly는 항상 있습니다.
 *   sentUsage는 보고에 넣은 사용 기록이며, 넣지 않았으면 null입니다.
 */
export function buildReport(state, record, today) {
  const { version } = GM_info.script;
  // 동의한 뒤 첫 주간 보고에는 사용 기록을 넣지 않는다
  const usage = record.weeklySent ? readUsage() : null;
  const weekly = {
    browser: getBrowser(navigator),
    manager: getManager(GM_info.scriptHandler),
    values: collectValues(getSources(state), state, usage),
  };
  const firstOfWeek = isFirstOfWeek(today, record.date);

  return {
    payload: {
      date: today,
      version: version.match(/^\d+\.\d+\.\d+/)?.[0] ?? version,
      channel: version.includes('nightly') ? 'nightly' : 'release',
      firstOfWeek,
      firstOfMonth: isFirstOfMonth(today, record.date),
      ...(firstOfWeek && { weekly }),
    },
    weekly,
    sentUsage: firstOfWeek ? usage : null,
  };
}

/**
 * '보낼 내용' 창에 보일 기능별 목록
 * @param {Object} state
 * @param {Object<string, (boolean|string)>} values  보고의 weekly.values
 * @param {boolean} includeUse                        사용 기록을 보내는지
 * @return {{id: string, name: string, rows: Array<[string, string]>}[]}
 */
export function describeValues(state, values, includeUse) {
  return getSources(state)
    .map(({ id, name, stats }) => {
      const rows = [];
      Object.entries(stats.set ?? {}).forEach(([key, definition]) => {
        const value = values[`${id}.set.${key}`];
        if (value === undefined) return;

        if (Array.isArray(definition)) {
          rows.push([definition[0], definition[1][value]]);
        } else {
          rows.push([definition, value ? '켬' : '끔']);
        }
      });
      Object.entries(stats.has ?? {}).forEach(([key, [label]]) => {
        const value = values[`${id}.has.${key}`];
        if (value !== undefined) rows.push([label, value ? '있음' : '없음']);
      });
      Object.entries(stats.use ?? {}).forEach(([key, label]) => {
        let text = '다음 주부터';
        if (includeUse) {
          text = values[`${id}.use.${key}`] ? '사용함' : '사용 안 함';
        }
        rows.push([label, text]);
      });

      return { id, name, rows };
    })
    .filter(({ rows }) => rows.length > 0);
}

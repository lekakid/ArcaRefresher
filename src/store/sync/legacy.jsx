// 예전 버전에서 내보낸 설정 파일을 지금 형식으로 바꾼다.
import { deleteValue, getValue, setValue } from '../storage';

const SHORTKEY_ID = '__ShortKey__';
const LEGACY_SHORTKEY_KEY = 'ShortKey';
const USER_COLOR_KEY = 'UserColor';

// core/ShortKey/slice의 migrateLegacyStorage와 같은 규칙
const LEGACY_ACTIONS = {
  refresh: 'SiteShortKey/refresh',
  moveTop: 'SiteShortKey/moveTop',
  prevChannel: 'SiteShortKey/prevChannel',
  nextChannel: 'SiteShortKey/nextChannel',
  write: 'BoardShortKey/write',
  prevCategory: 'BoardShortKey/prevCategory',
  nextCategory: 'BoardShortKey/nextCategory',
  prev: 'BoardShortKey/prev',
  next: 'BoardShortKey/next',
  goBoard: 'BoardShortKey/goBoard',
  goBest: 'BoardShortKey/goBest',
  comment: 'ArticleShortKey/comment',
  recommend: 'ArticleShortKey/recommend',
  scrap: 'ArticleShortKey/scrap',
};

/**
 * 예전 키를 지금 키로 옮긴 사본을 돌려줍니다.
 * @param {Object} data     파일 내용
 * @param {Object} defaults id별 defaultStorage
 */
export function convertLegacyKeys(data, defaults) {
  const result = { ...data };

  const legacy = result[LEGACY_SHORTKEY_KEY];
  if (legacy) {
    const keyTable = (Array.isArray(legacy.keyTable) ? legacy.keyTable : [])
      .filter((item) => Object.hasOwn(LEGACY_ACTIONS, item?.action))
      .map(({ action, key }) => ({ action: LEGACY_ACTIONS[action], key }));
    result[SHORTKEY_ID] = { ...defaults[SHORTKEY_ID], ...legacy, keyTable };
  }

  // 색만 있고 메모가 없는 파일도 메모 변환을 거치게 한다.
  if (result[USER_COLOR_KEY]) result.Memo ??= {};

  return result;
}

function writeValue(key, value) {
  if (value === undefined) deleteValue(key);
  else setValue(key, value);
}

/**
 * Memo의 updater는 저장소의 UserColor를 읽고 지우므로, 변환하는 동안만
 * 파일의 값으로 바꿔 두고 원래대로 되돌립니다.
 */
export function withUserColor(data, task) {
  const original = getValue(USER_COLOR_KEY);
  try {
    writeValue(USER_COLOR_KEY, data[USER_COLOR_KEY]);
    return task();
  } finally {
    writeValue(USER_COLOR_KEY, original);
  }
}

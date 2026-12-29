// 단축키를 쓰지 않으면 이 파일을 지운다. 순환 참조를 막기 위해 info만 import한다.
import info from './info';

/** @type {ShortKeyInfo} */
export default {
  id: info.id,
  actions: [
    {
      action: 'open',
      label: '창 열기',
      defaultKey: 'KeyM',
      active: ['board', 'article'],
    },
  ],
};

import info from './info';

/** @type {ShortKeyInfo} */
export default {
  id: info.id,
  actions: [
    {
      action: 'refresh',
      label: '새로고침',
      defaultKey: 'KeyR',
      active: ['article', 'board'],
    },
    {
      action: 'moveTop',
      label: '가장 위로 스크롤',
      defaultKey: 'KeyT',
      active: ['article', 'board'],
    },
    {
      action: 'prevChannel',
      label: '이전 구독 채널',
      defaultKey: 'KeyZ',
      active: ['article', 'board'],
    },
    {
      action: 'nextChannel',
      label: '다음 구독 채널',
      defaultKey: 'KeyX',
      active: ['article', 'board'],
    },
  ],
};

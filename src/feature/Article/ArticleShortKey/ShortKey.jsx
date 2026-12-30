import info from './info';

/** @type {ShortKeyInfo} */
export default {
  id: info.id,
  actions: [
    {
      action: 'comment',
      label: '댓글 목록/입력창으로 이동',
      defaultKey: 'KeyC',
      active: ['article'],
    },
    {
      action: 'recommend',
      label: '게시물 추천',
      defaultKey: 'KeyF',
      active: ['article'],
    },
    {
      action: 'scrap',
      label: '게시물 스크랩',
      defaultKey: 'KeyB',
      active: ['article'],
    },
  ],
};

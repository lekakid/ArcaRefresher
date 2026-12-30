import info from './info';

/** @type {ShortKeyInfo} */
export default {
  id: info.id,
  actions: [
    {
      action: 'write',
      label: '글 작성',
      defaultKey: 'KeyW',
      active: ['article', 'board'],
    },
    {
      action: 'prevCategory',
      label: '이전 카테고리',
      defaultKey: 'KeyC',
      active: ['board'],
    },
    {
      action: 'nextCategory',
      label: '다음 카테고리',
      defaultKey: 'KeyV',
      active: ['board'],
    },
    {
      action: 'prev',
      label: '이전 글/게시판 이전 페이지',
      defaultKey: 'KeyA',
      active: ['article', 'board'],
    },
    {
      action: 'next',
      label: '다음 글/게시판 다음 페이지',
      defaultKey: 'KeyS',
      active: ['article', 'board'],
    },
    {
      action: 'goBoard',
      label: '게시물 조회 직전으로/검색 첫 페이지로/검색 조건 해제',
      defaultKey: 'KeyQ',
      active: ['article', 'board'],
    },
    {
      action: 'goBest',
      label: '개념글 페이지 토글',
      defaultKey: 'KeyE',
      active: ['board'],
    },
  ],
};

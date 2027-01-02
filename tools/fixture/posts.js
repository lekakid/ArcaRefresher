// 게시물 네 개의 제목, 본문 HTML, 댓글 문구
import { ANIMATIONS, IMAGES, SPECIAL_IMAGES } from './images.js';

const encode = (text) => Buffer.from(text, 'utf8').toString('base64');

const split = (text, count) => {
  const size = Math.ceil(text.length / count);
  return Array.from({ length: count }, (_, i) =>
    text.slice(i * size, (i + 1) * size),
  );
};

const p = (text) => `<p>${text}</p>`;
const h3 = (text) => `<h3>${text}</h3>`;
const link = (href, text) => `<a href="${href}">${text}</a>`;
const slot = (name) => p(`{{${name}}}`);
const join = (...parts) => `${parts.flat(Infinity).join('\n')}\n`;

const notice = (text) =>
  p(`아카 리프레셔의 기능을 확인하려고 만든 게시물입니다. ${text}`);

/**
 * 코드 뒤의 줄이 영문이나 숫자로 시작하면 이어진 코드로 읽으므로 제목과 설명은 한글로 시작한다.
 * links는 복호화로 나와야 하는 주소, invalid는 주소가 아닌 결과다.
 */
export const BASE64_CASES = (() => {
  const url = (name) => `https://example.com/base64/${name}`;
  const multiLine = url('multi-line/a-rather-long-path-for-line-breaks');
  const multiBlock = url('multi-paragraph/another-long-path-for-blocks');
  const several = [
    url('several-first'),
    'https://example.org/base64/several-second',
    url('several-third'),
  ];
  const nested = 'https://example.org/base64/nested';
  const anchor = url('inside-anchor');
  const styled = url('split-by-style');
  const plain = 'httpd는 웹 서버 이름이며 주소가 아닙니다';
  const bare = 'httpbin.example.com/base64/no-scheme';
  const [head, middle, tail] = split(encode(styled), 3);

  return [
    {
      title: '한 줄 주소',
      expected: '주소 1개로 복호화됩니다.',
      html: p(encode(url('single-line'))),
      links: [url('single-line')],
    },
    {
      title: '여러 줄로 나뉜 코드',
      expected: '세 줄을 이어 주소 1개가 됩니다.',
      html: p(split(encode(multiLine), 3).join('<br>')),
      links: [multiLine],
    },
    {
      title: '여러 문단으로 나뉜 코드',
      expected: '세 문단을 이어 주소 1개가 됩니다.',
      html: split(encode(multiBlock), 3).map(p).join('\n'),
      links: [multiBlock],
    },
    {
      title: '코드 하나에 주소 여러 개',
      expected: '주소 3개가 줄을 나눠 표시됩니다.',
      html: p(encode(`${several[0]}\n${several[1]} ${several[2]}`)),
      links: several,
    },
    {
      title: '두 번 인코딩한 코드',
      expected: '끝까지 풀어 주소 1개가 됩니다.',
      html: p(encode(encode(nested))),
      links: [nested],
    },
    {
      title: '링크 안의 코드',
      expected: '링크가 복호화한 주소로 바뀝니다.',
      html: p(link(url('anchor-original'), encode(anchor))),
      links: [anchor],
    },
    {
      title: '글꼴 효과로 쪼개진 코드',
      expected: '조각을 이어 주소 1개가 됩니다.',
      html: p(`${head}<strong>${middle}</strong><em>${tail}</em>`),
      links: [styled],
    },
    {
      title: '주소가 아닌 결과',
      expected: '글자가 풀리고 주소 형식이 아니라는 경고가 붙습니다.',
      html: p(encode(plain)),
      invalid: plain,
    },
    {
      title: '앞부분(스킴)이 없는 주소',
      expected: '주소 1개가 되고 보안 연결 주소로 열립니다.',
      html: p(encode(bare)),
      links: [`https://${bare}`],
    },
  ];
})();

const textBody = () =>
  join(
    notice('복호화 결과와 링크 처리를 확인합니다.'),
    BASE64_CASES.map(({ title, expected, html }) => [
      '<hr>',
      h3(title),
      p(`기대 결과: ${expected}`),
      html,
    ]),
    '<hr>',
    h3('외부 링크'),
    p(link('http://example.com/external-http', '보안 연결이 아닌 외부 링크')),
    p(link('https://example.org/external-https', '보안 연결 외부 링크')),
    h3('내부 링크'),
    p(link('https://arca.live/b/namurefresher', '리프레셔 채널로 가는 링크')),
    h3('이용자 멘션'),
    slot('멘션'),
  );

const mediaBody = () =>
  join(
    notice('이미지와 영상, 생성 정보 읽기를 확인합니다.'),
    h3('크기가 다른 이미지'),
    ['01-wide.png', '02-tall.png', '03-small.png'].map(slot),
    h3('일반 이미지'),
    ['04-plain.png', '05-plain.jpg', '06-plain.webp'].map(slot),
    h3('움직이는 그림과 영상'),
    ANIMATIONS.map(({ file }) => slot(file)),
    h3('생성 정보와 촬영 정보'),
    IMAGES.filter(({ number }) => number >= 10).map(({ file }) => slot(file)),
    h3('같은 이미지 다시 넣기'),
    slot('04-plain.png'),
    h3('아카콘'),
    slot('아카콘'),
  );

const commentBody = () =>
  join(notice('댓글 기능을 확인합니다. 내용은 댓글을 봐 주세요.'));

const specialBody = () =>
  join(
    slot(SPECIAL_IMAGES[0].file),
    notice('맨 앞의 아주 작은 미리보기 이미지를 확인합니다.'),
    slot(SPECIAL_IMAGES[1].file),
    p('이 게시물은 글쓰기 설정에서 스포일러를 켜 둡니다.'),
  );

export const POSTS = {
  comment: {
    env: 'INSPECT_ARTICLE_COMMENT',
    title: '[리프레셔 확인용] 댓글 기능',
    body: commentBody,
    media: [],
  },
  media: {
    env: 'INSPECT_ARTICLE_MEDIA',
    title: '[리프레셔 확인용] 이미지·영상·생성 정보',
    body: mediaBody,
    media: [...IMAGES, ...ANIMATIONS]
      .sort((a, b) => a.number - b.number)
      .map(({ file }) => ({ file })),
    manual: ['아카콘'],
  },
  text: {
    env: 'INSPECT_ARTICLE_TEXT',
    title: '[리프레셔 확인용] Base64와 링크',
    body: textBody,
    media: [],
    manual: ['멘션'],
  },
  special: {
    env: 'INSPECT_ARTICLE_SPECIAL',
    title: '[리프레셔 확인용] 작은 미리보기와 스포일러',
    body: specialBody,
    media: [
      { file: SPECIAL_IMAGES[0].file, width: 8, height: 8 },
      { file: SPECIAL_IMAGES[1].file },
    ],
  },
};

const COMMENT_URL = 'https://example.com/comment/base64';

export const COMMENT_LINKS = [COMMENT_URL];

export const COMMENTS = [
  {
    id: 'long',
    purpose: '접히는 긴 댓글',
    text: [
      '긴 댓글이 접히는지 확인합니다.',
      ...Array.from({ length: 40 }, (_, i) => `확인용 ${i + 1}번째 줄입니다.`),
    ].join('\n'),
  },
  { id: 'normal', purpose: '일반 댓글', text: '일반 댓글입니다.' },
  {
    id: 'reply',
    purpose: '답글',
    replyTo: 'normal',
    text: '일반 댓글에 다는 답글입니다.',
  },
  {
    id: 'reply2',
    purpose: '답글의 답글',
    replyTo: 'reply',
    text: '답글에 다시 다는 답글입니다.',
  },
  {
    id: 'edit',
    purpose: '수정할 댓글',
    text: '수정하기 전의 댓글입니다.',
    editedText: '수정한 뒤의 댓글입니다.',
  },
  {
    id: 'base64',
    purpose: 'Base64 댓글',
    text: `인코딩한 주소입니다.\n${encode(COMMENT_URL)}`,
  },
  {
    id: 'link',
    purpose: '외부 링크 댓글',
    text: '외부 링크 확인용입니다.\nhttps://example.org/comment/link',
  },
];

export const MANUAL_COMMENTS = [
  '음성 댓글은 사람이 직접 답니다.',
  '비로그인 댓글은 사람이 직접 답니다.',
];

export function commentsMarkdown() {
  const purposeOf = (id) => COMMENTS.find((c) => c.id === id).purpose;
  const block = (text) => ['```', text, '```'];

  return join(
    '# 댓글 문구',
    COMMENTS.map((c, i) => [
      '',
      `## ${i + 1}. ${c.purpose}`,
      ...(c.replyTo ? ['', `'${purposeOf(c.replyTo)}'에 답글로 답니다.`] : []),
      '',
      ...block(c.text),
      ...(c.editedText
        ? ['', '등록한 뒤 다음으로 수정합니다.', '', ...block(c.editedText)]
        : []),
    ]),
    '',
    '## 직접 다는 댓글',
    '',
    MANUAL_COMMENTS.map((text) => `- ${text}`),
  );
}

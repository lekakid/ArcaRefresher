# 확인용 게시물 재료

실제 사이트에서 리프레셔를 확인할 때 여는 게시물 네 개의 이미지·영상, 본문, 댓글 문구를 만든다. 게시물 수정과 업로드는 사람이 하거나 지시받은 에이전트가 한다.

## 실행

```sh
node tools/fixture/build.js    # .inspect/fixture/에 만든다. ffmpeg가 PATH에 있어야 한다.
node tools/fixture/verify.js   # 만든 결과를 src의 파서로 검사한다.
```

## 결과물

| 경로            | 내용                                                                              |
| --------------- | --------------------------------------------------------------------------------- |
| `manifest.json` | 게시물별 제목, 본문 파일, 올릴 파일의 순서와 표시 크기, 직접 채울 자리, 환경 변수 |
| `comment/`      | 본문, 댓글 문구(`comments.json`, `comments.md`)                                   |
| `media/`        | 본문, 이미지와 영상                                                               |
| `text/`         | 본문(Base64, 링크, 멘션)                                                          |
| `special/`      | 본문, 작은 미리보기로 쓸 이미지와 일반 이미지                                     |

## 게시물에 반영하는 순서

1. 게시물을 수정 화면으로 열고 제목을 `manifest.json`의 값으로 바꾼다.
2. `body.html`을 에디터의 HTML 보기에 붙여 넣는다.
3. `media`의 파일을 적힌 순서대로 올려 `{{파일이름}}` 문단 자리에 넣는다.
   - 같은 표시가 두 번 있으면 같은 파일을 두 번 넣는다.
   - `width`, `height`가 있으면 그 크기로 표시한다.
   - 이미지 업로드 창에서 `Exif 데이터 보존`을 켜고 올린다. 끄면 생성 정보가 사라질 수 있다.
4. `{{멘션}}` 자리에는 `@닉네임`을 적고, `{{아카콘}}` 자리에는 에디터에서 아카콘을 넣는다.
5. special 게시물은 글쓰기 설정에서 스포일러를 켠다.
6. 저장한다. 채널의 금지 문구에 `http://`가 있으면 text 게시물이 거부되므로 저장하는 동안 풀어 둔다.
7. comment 게시물에 `comments.md`의 댓글을 단다. 음성 댓글과 비로그인 댓글은 사람이 단다.

삭제된 댓글은 게시물에 준비해 둘 수 없다. 작성자가 직접 지우면 흔적이 남지 않고, 채널 관리자가 지운 댓글도 관리자 계정에서만 일주일 동안 보인다. 확인할 때마다 따로 준비한다.

## 주소 적기

`tools/inspect/.env`의 `INSPECT_ARTICLE_COMMENT`, `INSPECT_ARTICLE_MEDIA`, `INSPECT_ARTICLE_TEXT`, `INSPECT_ARTICLE_SPECIAL`에 `/b/채널/번호` 형식으로 적는다. `.env`는 커밋하지 않으며, 주소를 코드나 문서에 적지 않는다.

확인 스크립트에서는 `articles`로 연다.

```js
export default async ({ open, articles }) => {
  await open(articles.media, { storage: {} });
};
```

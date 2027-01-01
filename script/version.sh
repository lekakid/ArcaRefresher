#! /bin/bash

# 버전을 올려 커밋하고 머지한다. 푸시는 하지 않는다
# 패치(patch)는 hotfix 브랜치의 수정만, 마이너(minor)는 develop 전체를 담는다

set -e

fail() {
  printf '%s\n' "$@" >&2
  exit 1
}

branch=$(git branch --show-current)

case "$1" in
  patch)
    [ "$branch" = "hotfix" ] ||
      fail "패치 버전은 master에서 만든 hotfix 브랜치에서만 올립니다. (현재: $branch)"
    ;;
  minor)
    [ "$branch" = "develop" ] ||
      fail "마이너 버전은 develop에서만 올립니다. (현재: $branch)"
    ;;
  preminor) ;;
  *) fail "사용법: version.sh patch|minor" ;;
esac

if [ "$1" != "preminor" ] ; then
  # pnpm version은 추적되지 않는 파일만 있어도 실패한다
  [ -z "$(git status --porcelain)" ] ||
    fail "커밋하지 않은 변경이나 새 파일이 있어 중단합니다."

  # 정식 배포는 CHANGELOG.md의 '## {next}'에 항목이 있어야 한다
  sed -n '/^## {next}[[:space:]]*$/,/^## /p' CHANGELOG.md 2>/dev/null |
    grep -q '^[[:space:]]*- ' ||
    fail "CHANGELOG.md의 '## {next}' 아래에 '- ' 항목이 없어 중단합니다."
fi

if [ "$1" = "patch" ] ; then
  git merge-base --is-ancestor master HEAD ||
    fail "$branch에 최신 master가 없습니다. master를 머지한 뒤 다시 실행하세요."

  # develop에서 만든 브랜치면 개발 중인 기능까지 배포된다
  [ "$(git rev-list --count HEAD ^master)" = "$(git rev-list --count HEAD ^master ^develop)" ] ||
    fail "$branch에 아직 배포하지 않은 develop의 커밋이 있어 중단합니다."
fi

pnpm version $1 $2 --no-git-tag-version
version="v$(node -p "require('./package.json').version")"

if [ "$1" != "preminor" ] ; then
  # 나이틀리 변경 내역은 정식 버전의 변경사항에 남기지 않는다
  awk -v BINMODE=3 '
    /^## / { next_entry = /^## \{next\}/; skip = 0 }
    /^### / { skip = next_entry && /^### 나이틀리 변경 내역/ }
    !skip
  ' CHANGELOG.md > CHANGELOG.md.tmp
  mv CHANGELOG.md.tmp CHANGELOG.md

  # -b: CRLF 줄바꿈을 그대로 둔다
  sed -b -i "s/^## {next}[[:blank:]]*\(\r\?\)$/## ${version#v}\1/" CHANGELOG.md

  # _next 폴더의 이미지를 배포할 버전의 폴더로 옮긴다
  if [ -n "$(git ls-files docs/changelog/_next)" ] ; then
    mkdir -p "docs/changelog/${version#v}"
    git mv docs/changelog/_next/* "docs/changelog/${version#v}/"
    # 빈 폴더가 남으면 지운다
    rmdir docs/changelog/_next 2>/dev/null || true
    sed -b -i "s#(docs/changelog/_next/#(docs/changelog/${version#v}/#" CHANGELOG.md
  fi
  git add CHANGELOG.md
fi

git commit -am "[version] $version"

if [ "$1" != "preminor" ] ; then
  git checkout master
  git merge "$branch" -m "[version] $version" --no-ff
  git checkout develop
fi

if [ "$1" = "patch" ] ; then
  git merge "$branch" -m "[version] $version 수정사항을 develop에 반영" --no-ff ||
    fail "" \
      "master에는 $version이 머지됐고, develop 머지는 충돌로 멈췄습니다." \
      "충돌을 고친 뒤 'git add'와 'git commit'으로 마무리하세요." \
      "CHANGELOG.md는 '## {next}'를 위에, '## ${version#v}'를 그 아래에 둡니다." \
      "마무리한 뒤 'git branch -d $branch'로 $branch 브랜치를 삭제하세요."

  # 다음 패치는 최신 master에서 새로 만든 hotfix로 배포한다
  git branch -d "$branch"
fi

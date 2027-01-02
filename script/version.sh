#! /bin/bash

# 버전을 올리거나 배포할 브랜치를 머지한다. 푸시는 하지 않는다
# patch: hotfix의 수정만 담아 버전을 올리고 master와 develop에 머지한다
# minor: develop에서 버전을 올리고, 배포를 준비할 release 브랜치를 만든다
# release: release를 master와 develop에 머지한다

set -e

fail() {
  printf '%s\n' "$@" >&2
  exit 1
}

has_branch() {
  git show-ref --verify --quiet "refs/heads/$1"
}

# GitHub에서 머지한 PR이 빠진 채 배포되지 않게 한다
check_remote() {
  remote=$(git ls-remote origin "refs/heads/$branch") ||
    fail "원격 $branch를 확인하지 못해 중단합니다."
  remote=${remote%%[[:space:]]*}
  [ -z "$remote" ] || git merge-base --is-ancestor "$remote" HEAD 2>/dev/null ||
    fail "원격 $branch에 받아 오지 않은 커밋이 있어 중단합니다. git pull을 실행하세요."
}

# develop에 머지한 뒤에만 부른다. -d는 푸시하지 않은 커밋이 있으면 거부한다
delete_branch() {
  git branch -D "$branch"
  [ -z "$remote" ] ||
    echo "master를 푸시한 뒤, 열린 PR의 대상을 develop으로 바꾸고 원격 $branch를 삭제하세요."
}

branch=$(git branch --show-current)

case "$1" in
  patch)
    [ "$branch" = "hotfix" ] ||
      fail "패치 버전은 master에서 만든 hotfix 브랜치에서만 올립니다. (현재: $branch)"
    # 패치를 함께 내면 release와 버전, 변경사항이 충돌한다
    ! has_branch release ||
      fail "배포를 준비 중인 release 브랜치가 있어 중단합니다. 급한 수정은 release에 넣으세요."
    ;;
  minor)
    [ "$branch" = "develop" ] ||
      fail "마이너 버전은 develop에서만 올립니다. (현재: $branch)"
    for name in release hotfix ; do
      ! has_branch "$name" ||
        fail "$name 브랜치가 남아 있어 중단합니다. 먼저 배포하거나 정리하세요."
    done
    ;;
  release)
    [ "$branch" = "release" ] ||
      fail "마이너 버전은 release 브랜치에서만 배포합니다. (현재: $branch)"
    ;;
  preminor) ;;
  *) fail "사용법: version.sh patch|minor|release" ;;
esac

if [ "$1" != "preminor" ] ; then
  # pnpm version은 추적되지 않는 파일만 있어도 실패한다
  [ -z "$(git status --porcelain)" ] ||
    fail "커밋하지 않은 변경이나 새 파일이 있어 중단합니다."
fi

if [ "$1" = "release" ] ; then
  # 버전은 minor에서 이미 올렸다
  version="v$(node -p "require('./package.json').version")"

  ! git show-ref --verify --quiet "refs/tags/$version" ||
    fail "$version 태그가 이미 있어 중단합니다."

  # release의 변경사항은 배포할 버전 아래에 바로 적는다
  ! grep -q '^## {next}' CHANGELOG.md ||
    fail "CHANGELOG.md에 '## {next}'가 있어 중단합니다. 내용을 '## ${version#v}' 아래로 옮기세요."
  [ -z "$(git ls-files docs/changelog/_next)" ] ||
    fail "docs/changelog/_next에 파일이 있어 중단합니다. docs/changelog/${version#v} 폴더로 옮기세요."

  check_remote

  git checkout master
  git merge release -m "[version] $version" --no-ff
  git checkout develop
  git merge release -m "[version] $version 수정사항을 develop에 반영" --no-ff ||
    fail "" \
      "master에는 $version이 머지됐고, develop 머지는 충돌로 멈췄습니다." \
      "충돌을 고친 뒤 'git add'와 'git commit'으로 마무리하세요." \
      "머지 커밋까지 만든 뒤 'git branch -D release'로 release 브랜치를 삭제하세요."
  delete_branch
  exit 0
fi

if [ "$1" != "preminor" ] ; then
  # 정식 배포는 CHANGELOG.md의 '## {next}'에 항목이 있어야 한다
  sed -n '/^## {next}[[:space:]]*$/,/^## /p' CHANGELOG.md 2>/dev/null |
    grep -q '^[[:space:]]*- ' ||
    fail "CHANGELOG.md의 '## {next}' 아래에 '- ' 항목이 없어 중단합니다."
fi

if [ "$1" = "minor" ] ; then
  # 한시 코드(@temporary)는 최소 지원 버전이 그 버전에 이르면 제거하고 배포한다
  min=$(sed -n "s/^export const MIN_SUPPORTED_VERSION = '\([0-9.]*\)'.*/\1/p" src/constants/version.jsx)
  [ -n "$min" ] ||
    fail "src/constants/version.jsx에서 MIN_SUPPORTED_VERSION을 읽지 못해 중단합니다."

  # 버전을 잘못 적은 태그도 놓치지 않도록 함께 출력한다
  expired=$(git grep -n '@temporary' -- src | awk -v min="$min" '
    {
      sub(/\r$/, "")
      if (match($0, /@temporary [0-9]+\.[0-9]+\.[0-9]+ /)) {
        split(substr($0, RSTART + 11, RLENGTH - 12), v, ".")
        split(min, m, ".")
        for (i = 1; i < 3 && v[i] + 0 == m[i] + 0; i++);
        if (v[i] + 0 > m[i] + 0) next
      }
      print
    }
  ')
  [ -z "$expired" ] ||
    fail "제거할 때가 됐거나 버전을 잘못 적은 한시 코드가 있어 중단합니다. (최소 지원 버전: $min)" "$expired"

  # 3개월 전에 배포돼 있던 마이너 버전이 최소 지원 버전보다 높으면 그대로 배포할지 묻는다
  recommended=$(git for-each-ref --format='%(creatordate:unix) %(refname:short)' 'refs/tags/v*' |
    awk -v min="$min" -v limit="$(date -d '3 months ago' +%s)" '
      BEGIN { split(min, m, "."); major = m[1] + 0; minor = m[2] + 0 }
      $1 <= limit && $2 ~ /^v[0-9]+\.[0-9]+\.[0-9]+$/ {
        split(substr($2, 2), v, ".")
        if (v[1] + 0 > major || (v[1] + 0 == major && v[2] + 0 > minor)) {
          major = v[1] + 0
          minor = v[2] + 0
          found = 1
        }
      }
      END { if (found) print major "." minor ".0" }
    ')
  if [ -n "$recommended" ] ; then
    printf '%s\n' "최소 지원 버전을 올릴 때가 됐습니다." \
      "  현재: $min" \
      "  추천: $recommended (3개월 전 기준)"
    printf '올리지 않고 그대로 배포할까요? [y/N] '
    # 입력을 받을 수 없으면 중단한다
    read -r answer || answer=""
    case "$answer" in
      y|Y) ;;
      *) fail "" "최소 지원 버전을 올린 뒤 다시 실행하세요." ;;
    esac
  fi
fi

if [ "$1" = "patch" ] ; then
  git merge-base --is-ancestor master HEAD ||
    fail "$branch에 최신 master가 없습니다. master를 머지한 뒤 다시 실행하세요."

  # develop에서 만든 브랜치면 개발 중인 기능까지 배포된다
  [ "$(git rev-list --count HEAD ^master)" = "$(git rev-list --count HEAD ^master ^develop)" ] ||
    fail "$branch에 아직 배포하지 않은 develop의 커밋이 있어 중단합니다."

  check_remote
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

if [ "$1" = "minor" ] ; then
  # develop은 다음 마이너 버전의 개발을 이어간다
  git branch release
  echo "$version을 준비할 release 브랜치를 만들었습니다."
fi

if [ "$1" = "patch" ] ; then
  git checkout master
  git merge "$branch" -m "[version] $version" --no-ff
  git checkout develop
  git merge "$branch" -m "[version] $version 수정사항을 develop에 반영" --no-ff ||
    fail "" \
      "master에는 $version이 머지됐고, develop 머지는 충돌로 멈췄습니다." \
      "충돌을 고친 뒤 'git add'와 'git commit'으로 마무리하세요." \
      "CHANGELOG.md는 '## {next}'를 위에, '## ${version#v}'를 그 아래에 둡니다." \
      "머지 커밋까지 만든 뒤 'git branch -D $branch'로 $branch 브랜치를 삭제하세요."

  # 다음 패치는 최신 master에서 새로 만든 hotfix로 배포한다
  delete_branch
fi

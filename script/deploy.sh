#! /bin/bash

set -e

branch=$(git branch --show-current)

# 정식 배포는 CHANGELOG.md의 '## next'에 항목이 있어야 한다
if [ "$1" != "preminor" ] &&
  ! sed -n '/^## next[[:space:]]*$/,/^## /p' CHANGELOG.md 2>/dev/null |
    grep -q '^[[:space:]]*- ' ; then
  echo "CHANGELOG.md의 '## next' 아래에 '- ' 항목이 없어 배포를 중단합니다." >&2
  exit 1
fi

pnpm version $1 $2 --no-git-tag-version
version="v$(node -p "require('./package.json').version")"

if [ "$1" != "preminor" ] ; then
  # -b: CRLF 줄바꿈을 그대로 둔다
  sed -b -i "s/^## next[[:blank:]]*\(\r\?\)$/## ${version#v}\1/" CHANGELOG.md
  git add CHANGELOG.md
fi

git commit -am "[version] $version"

if [ "$1" != "preminor" ] ; then
  git checkout master
  git merge $branch -m "[version] $version" --no-ff
  git checkout develop
fi
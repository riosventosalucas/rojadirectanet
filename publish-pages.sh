#!/bin/sh
set -eu
npm run build:pages
test -f dist/index.html
test -f dist/.nojekyll
tmp=$(mktemp -d)
trap 'rm -f "$tmp/index"; rmdir "$tmp"' EXIT
head=$(git ls-remote origin refs/heads/gh-pages)
if [ -n "$head" ]; then
  git fetch origin gh-pages
  set -- -p "$(git rev-parse FETCH_HEAD)"
else
  set --
fi
export GIT_INDEX_FILE="$tmp/index"
git --work-tree="$PWD/dist" add -f -A -- .
tree=$(git write-tree)
git ls-tree --name-only "$tree"
commit=$(git commit-tree "$tree" "$@" -m "Publicar Roja Directa NET desde $(git rev-parse --short HEAD)")
git push origin "$commit:refs/heads/gh-pages"

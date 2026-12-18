#!/bin/sh
set -eu
if [ "${1:-}" = legacy ]; then
  remote=origin
  branch=gh-pages
  npm run build:pages -- --base=/rojadirectanet/
else
  remote=site
  branch=main
  npm run build:pages
fi
test -f dist/index.html
test -f dist/.nojekyll
tmp=$(mktemp -d)
trap 'rm -f "$tmp/index"; rmdir "$tmp"' EXIT
head=$(git ls-remote "$remote" "refs/heads/$branch")
if [ -n "$head" ]; then
  git fetch "$remote" "$branch"
  set -- -p "$(git rev-parse FETCH_HEAD)"
else
  set --
fi
export GIT_INDEX_FILE="$tmp/index"
git --work-tree="$PWD/dist" add -f -A -- .
tree=$(git write-tree)
git ls-tree --name-only "$tree"
commit=$(git commit-tree "$tree" "$@" -m "Publicar Roja Directa NET desde $(git rev-parse --short HEAD)")
git push "$remote" "$commit:refs/heads/$branch"

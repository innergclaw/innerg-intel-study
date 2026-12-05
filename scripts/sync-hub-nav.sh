#!/usr/bin/env bash
# Copy the canonical shared nav (assets/hub-nav.js + assets/hub-nav.css) into every
# INNERG INTEL site and open one pull request per site. Nothing is merged.
#
#   scripts/sync-hub-nav.sh           open PRs where a copy is out of date
#   scripts/sync-hub-nav.sh --check   only report which sites are out of date
#
# Needs: git, gh (logged in with push access to innergclaw).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
JS="$ROOT/assets/hub-nav.js"
CSS="$ROOT/assets/hub-nav.css"
VERSION="$(sed -n 's/.*hub-nav.js v\([0-9.]*\).*/\1/p' "$JS" | head -1)"
CHECK_ONLY="${1:-}"

# repo  folder-that-holds-the-copy
SITES="
innerg-research assets
innerg-pulse .
innergreads .
innerg-ai-classes .
innerg-ai-program-signup .
innerg-but-si-can .
innerg-watchlist .
innerg-team .
innerg-ecosystem .
innerg-learn .
nasirr-mayo-brand .
"

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

echo "$SITES" | while read -r repo dir; do
  [ -z "$repo" ] && continue
  git clone -q --depth 1 "https://github.com/innergclaw/$repo.git" "$WORK/$repo"
  cd "$WORK/$repo"
  if cmp -s "$JS" "$dir/hub-nav.js" && cmp -s "$CSS" "$dir/hub-nav.css"; then
    echo "ok        $repo"
    continue
  fi
  echo "outdated  $repo"
  [ "$CHECK_ONLY" = "--check" ] && continue
  branch="chore/hub-nav-v$VERSION-$(date +%Y%m%d%H%M)"
  git checkout -q -b "$branch"
  cp "$JS" "$CSS" "$dir/"
  git add "$dir/hub-nav.js" "$dir/hub-nav.css"
  git commit -q -m "Sync shared INNERG INTEL nav (hub-nav v$VERSION)"
  git push -q -u origin "$branch"
  gh pr create --repo "innergclaw/$repo" --head "$branch" \
    --title "Sync shared INNERG INTEL nav (hub-nav v$VERSION)" \
    --body "Copies hub-nav.js and hub-nav.css from innergclaw/innerg-intel-study (canonical source). No other changes."
done

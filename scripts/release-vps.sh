#!/usr/bin/env bash
set -euo pipefail

root=${TAVERN_RELEASE_ROOT:?Ustaw TAVERN_RELEASE_ROOT}
mode=${1:-deploy}
repository=https://github.com/mciochu/tavern-of-zombies.git
health=${TAVERN_HEALTH_URL:-http://127.0.0.1:4173/tavern-of-zombies}
mkdir -p "$root/releases"
exec 9>"$root/update.lock"
flock -n 9 || exit 0

timestamp() { date -u '+%FT%TZ'; }
log() { printf '[%s] %s\n' "$(timestamp)" "$*"; }
read_current() { readlink "$root/current" || true; }
valid_release() {
  [[ "$1" =~ ^releases/[a-f0-9]{40}$ && -f "$root/$1/dist/src/main.js" ]]
}
switch_link() {
  local name=$1 target=$2 tmp="$root/.$1.$$"
  ln -s "$target" "$tmp"
  mv -Tf "$tmp" "$root/$name"
}
healthy() {
  local target=$1
  curl -fsS --max-time 10 "$health/" | cmp -s - "$root/$target/dist/index.html" &&
    curl -fsS --max-time 10 "$health/src/main.js" | cmp -s - "$root/$target/dist/src/main.js" &&
    curl -fsS --max-time 10 "$health/style.css" | cmp -s - "$root/$target/dist/style.css"
}
activate() {
  local target=$1 previous
  previous=$(read_current)
  valid_release "$target"
  if [[ "$previous" == "$target" ]]; then
    healthy "$target"
    return
  fi
  switch_link current "$target"
  if ! healthy "$target"; then
    log "Błąd kontroli HTTP po przełączeniu na $target"
    if valid_release "$previous"; then
      switch_link current "$previous"
      log "Przywrócono $previous"
    else
      unlink "$root/current"
    fi
    return 1
  fi
  if valid_release "$previous"; then switch_link previous "$previous"; fi
  log "Aktywna wersja: $target"
}
case "$mode" in
  rollback)
    target=$(readlink "$root/previous")
    activate "$target"
    touch "$root/paused"
    exit
    ;;
  deploy|prepare) ;;
  *) log "Tryby: deploy, prepare, rollback"; exit 2 ;;
esac
if [[ "$mode" == deploy && -e "$root/paused" ]]; then exit 0; fi
if [[ ! -d "$root/repo.git" ]]; then git init --bare -q "$root/repo.git"; fi
git --git-dir="$root/repo.git" fetch -q "$repository" +refs/heads/main:refs/heads/main
commit=$(git --git-dir="$root/repo.git" rev-parse --verify refs/heads/main)
target="releases/$commit"
if ! valid_release "$target"; then
  candidate=$(mktemp -d "$root/releases/.build.XXXXXXXX")
  cleanup() { if [[ -d "$candidate" ]]; then rm -rf -- "$candidate"; fi; }
  trap cleanup EXIT
  git --git-dir="$root/repo.git" archive "$commit" | tar -xf - -C "$candidate"
  (cd "$candidate" && npm ci && npm run verify)
  mv -T "$candidate" "$root/$target"
  log "Przygotowano $target"
fi
if [[ "$mode" == deploy ]]; then activate "$target"; fi

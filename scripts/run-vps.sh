#!/usr/bin/env bash
set -euo pipefail
root=${TAVERN_RELEASE_ROOT:?Ustaw TAVERN_RELEASE_ROOT}
export HOST=${HOST:-127.0.0.1} PORT=${PORT:-4176}
export TAVERN_STATIC_ROOT="$root/current/dist"
exec flock -n "$root/server.lock" node "$root/server.mjs"

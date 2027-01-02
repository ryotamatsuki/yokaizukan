#!/usr/bin/env bash
# Non-public, real candidate qualification. Never modifies release data.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(cd "$here/../../.." && pwd)"
cd "$root"
mkdir -p "$here/qualification-logs" "$here/screenshots"
mode="${1:?browser or performance}"
scenario="${2:-}"
cleanup() {
  if [[ -n "${preview_pid:-}" ]]; then kill "$preview_pid" 2>/dev/null || true; fi
  if [[ -n "${base_pid:-}" ]]; then kill "$base_pid" 2>/dev/null || true; fi
}
trap cleanup EXIT
git rev-parse HEAD > "$here/qualification-logs/commit.txt"
node --version >> "$here/qualification-logs/commit.txt"
python --version >> "$here/qualification-logs/commit.txt"
python "$here/verify.py" | tee "$here/qualification-logs/verify.log"
python "$here/preview.py" > "$here/qualification-logs/preview-server.log" 2>&1 &
preview_pid=$!
wait_server() {
  local port="$1" pid="$2"
  for _ in $(seq 1 60); do
    kill -0 "$pid" || return 1
    if curl --fail --silent --output /dev/null "http://127.0.0.1:$port/ehime.html"; then return 0; fi
    sleep 1
  done
  return 1
}
wait_server 4174 "$preview_pid"
cd "$here"
case "$mode" in
  browser)
    [[ "$scenario" =~ ^(320|360|390|640|768|1024|1280|1440)-(small|full|reduce|a11y)$ ]]
    node browser-check.mjs "$scenario" 2>&1 | tee "qualification-logs/browser-$scenario.log"
    ;;
  performance)
    (cd "$root" && exec python -m http.server 4175 --bind 127.0.0.1) > qualification-logs/base-server.log 2>&1 &
    base_pid=$!
    wait_server 4175 "$base_pid"
    node benchmark.mjs 2>&1 | tee qualification-logs/benchmark.log
    python -c 'import json; print(json.dumps(json.load(open("performance-comparison.json"))["comparison"],ensure_ascii=False))' | tee qualification-logs/benchmark-medians.log
    ;;
  *) echo "Unknown qualification mode: $mode" >&2; exit 2 ;;
esac

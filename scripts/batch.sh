#!/usr/bin/env bash
# Run all 15 case test links through the live pipeline (3 at a time) and save PDFs + summaries.
cd "$(dirname "$0")/.."
OUT=deliverables; mkdir -p "$OUT/kits" "$OUT/pdf"
TOK=$(grep "^TEAM_BYPASS_TOKEN=" .env.local | cut -d= -f2)
run() {
  n=$1; url=$2
  f="$OUT/kits/$(printf %02d "$n").ndjson"
  curl -s -N -m 290 -X POST http://localhost:3000/api/run -H "Content-Type: application/json" -H "x-team-token: $TOK" -d "{\"url\":\"$url\"}" > "$f"
  id=$(tail -1 "$f" | python3 -c 'import json,sys;print(json.loads(sys.stdin.read())["kit"]["id"])' 2>/dev/null)
  echo "$n $id"
}
export -f run; export OUT TOK
grep -oE "https://www\.[^ ]+" docs/01-case-yonergesi.md | head -15 | nl -w1 -s' ' | xargs -P 2 -L 1 bash -c 'run "$0" "$1"'

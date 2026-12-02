#!/usr/bin/env bash
# Smoke-test the three sponsor APIs with the keys in .env.local (prints timings, never the keys).
set -u
cd "$(dirname "$0")/.."
set -a; source .env.local; set +a
AUTH="$WIRO_API_KEY${WIRO_API_SECRET:+:$WIRO_API_SECRET}"

echo "== Wiro latency (JSON mode)"
for m in openai/gpt-5-6-luna openai/gpt-5-4-nano google/gemini-3-flash deepseek/v4-1-flash; do
  s=$(date +%s.%N)
  out=$(curl -s https://llm.wiro.ai/v1/chat/completions -H "Authorization: Bearer $AUTH" -H "Content-Type: application/json" \
    -d "{\"model\":\"$m\",\"max_completion_tokens\":800,\"response_format\":{\"type\":\"json_object\"},\"messages\":[{\"role\":\"system\",\"content\":\"Yalnızca JSON döndür.\"},{\"role\":\"user\",\"content\":\"JBL Flip 6 için 3 kısa Türkçe özellik ver: {\\\"features\\\":[...]}\"}]}")
  e=$(date +%s.%N)
  printf "%-26s %5.1fs  %s\n" "$m" "$(echo "$e - $s" | bc)" "$(echo "$out" | head -c 160)"
done

echo "== Scrape.do (plain, Vatan)"
s=$(date +%s.%N)
code=$(curl -s -o /tmp/hz-vatan.html -w "%{http_code}" "https://api.scrape.do/?token=$SCRAPEDO_TOKEN&geoCode=tr&url=$(python3 -c 'import urllib.parse;print(urllib.parse.quote("https://www.vatanbilgisayar.com/jbl-flip6-bluetooth-hoparlor-siyah.html"))')")
e=$(date +%s.%N)
printf "HTTP %s  %5.1fs  %s bytes\n" "$code" "$(echo "$e - $s" | bc)" "$(wc -c </tmp/hz-vatan.html)"

echo "== fal key check"
curl -s -o /dev/null -w "HTTP %{http_code}\n" -H "Authorization: Key $FAL_KEY" "https://queue.fal.run/fal-ai/nano-banana/edit/requests/00000000-0000-0000-0000-000000000000/status"

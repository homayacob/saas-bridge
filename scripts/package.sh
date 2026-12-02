#!/usr/bin/env bash
# Build the Drive submission folder: deliverables/Hazırız/{BILGI.txt, Veriler/, Medya/, Repo/}
set -u
cd "$(dirname "$0")/.."
PUB="scanning-percent-transportation-mistress.trycloudflare.com"
OUT="deliverables/Hazırız"
rm -rf "$OUT"; mkdir -p "$OUT/Veriler/scrape-do-ornekleri" "$OUT/Veriler/satis-kiti-pdf" "$OUT/Veriler/kit-json" "$OUT/Medya" "$OUT/Repo"
cp deliverables/BILGI.txt "$OUT/BILGI.txt"

# Scrape.do raw samples (already KVKK-sanitized) — newest 60
ls -t samples/* | head -60 | while read -r f; do cp "$f" "$OUT/Veriler/scrape-do-ornekleri/"; done

# One kit per test product: newest finished kit for each input URL
python3 -I - "$OUT" <<'EOF'
import json, glob, os, sys, re, urllib.request
out = sys.argv[1]
urls = re.findall(r"https://www\.[^\s]+", open("docs/01-case-yonergesi.md").read())[:15]
kits = []
for f in glob.glob(".kits/*.json"):
    try:
        k = json.load(open(f))
    except Exception:
        continue
    if k.get("status") == "done" and k.get("product"):
        kits.append(k)
best = {}
for k in sorted(kits, key=lambda k: k["createdAt"]):
    best[k["inputUrl"]] = k
lines = []
for i, u in enumerate(urls, 1):
    k = best.get(u)
    if not k:
        lines.append(f"{i:02d}\tYOK\t{u}")
        continue
    lines.append(f"{i:02d}\t{k['id']}\t{k['product']['name'][:60]}")
open(os.path.join(out, "kits.tsv"), "w").write("\n".join(lines) + "\n")
print("\n".join(lines))
EOF

# Make sure finished fal videos are saved into each kit (status route persists them)
while IFS=$'\t' read -r n id name; do
  [ "$id" = "YOK" ] && continue
  python3 -I - "$id" <<'EOF2'
import json, sys, urllib.parse, urllib.request, time
kid = sys.argv[1]
k = json.load(open(f".kits/{kid}.json"))
v = (k["media"].get("video") or {})
if v.get("requestId") and not v.get("url"):
    q = urllib.parse.urlencode({"model": v["model"], "id": v["requestId"], "kit": kid})
    for _ in range(3):
        r = json.loads(urllib.request.urlopen(f"http://localhost:3000/api/media/status?{q}", timeout=30).read())
        if r.get("status") in ("COMPLETED", "FAILED"):
            break
        time.sleep(5)
    print(kid, "video:", r.get("status"))
EOF2
done < "$OUT/kits.tsv"

while IFS=$'\t' read -r n id name; do
  [ "$id" = "YOK" ] && continue
  slug="$n-$(echo "$name" | iconv -f UTF-8 -t ASCII//TRANSLIT 2>/dev/null | tr 'A-Z' 'a-z' | sed -E 's/[^a-z0-9]+/-/g' | cut -c1-40)"
  curl -s -o "$OUT/Veriler/satis-kiti-pdf/$slug.pdf" -H "x-forwarded-host: $PUB" -H "x-forwarded-proto: https" "http://localhost:3000/api/kit/$id/pdf"
  cp ".kits/$id.json" "$OUT/Veriler/kit-json/$slug.json"
  # media: scene, beat images, main video, channel videos
  python3 -I - ".kits/$id.json" "$OUT/Medya/$slug" <<'EOF'
import json, os, sys, urllib.request
k = json.load(open(sys.argv[1])); d = sys.argv[2]; os.makedirs(d, exist_ok=True)
m = k["media"]; items = []
if m.get("sceneUrl"): items.append(("sahne.jpg", m["sceneUrl"]))
for b in m.get("beats") or []:
    if b.get("imageUrl"): items.append((f"{b['appeal']}.jpg", b["imageUrl"]))
if (m.get("video") or {}).get("url"): items.append(("video.mp4", m["video"]["url"]))
for ch, c in (m.get("channels") or {}).items():
    if (c.get("video") or {}).get("url"): items.append((f"kanal-{ch}.mp4", c["video"]["url"]))
for name, url in items:
    try:
        urllib.request.urlretrieve(url, os.path.join(d, name))
    except Exception as e:
        print("medya indirilemedi", name, e)
if m.get("captions"):
    def ts(t):
        return f"00:00:{int(t):02d},{int((t % 1) * 1000):03d}"
    srt = "\n".join(f"{i+1}\n{ts(c['start'])} --> {ts(c['end'])}\n{c['text']}\n" for i, c in enumerate(m["captions"]))
    open(os.path.join(d, "altyazi.srt"), "w").write(srt)
if m.get("sceneAlt"):
    open(os.path.join(d, "alt-metin.txt"), "w").write(m["sceneAlt"] + "\n" + "\n".join(f"{b['appeal']}: {b.get('alt','')}" for b in m.get("beats") or []))
EOF
done < "$OUT/kits.tsv"

# Repo link + zip (tracked files only; no .env, no node_modules)
echo "https://github.com/homayacob/saas-bridge" > "$OUT/Repo/repo-link.txt"
git archive --format=zip -o "$OUT/Repo/saas-bridge.zip" HEAD
du -sh "$OUT"/* | sort -k2

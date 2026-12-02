import json,glob,sys
rows=[]
for f in sorted(glob.glob('deliverables/kits/*.ndjson')):
    ev=[json.loads(l) for l in open(f) if l.strip()]
    ks=[e['kit'] for e in ev if e.get('type')=='kit']
    if not ks: print(f, 'NO KIT'); continue
    k=ks[-1]; p=k.get('product') or {}
    ok=sum(s['status']=='ok' for s in k['sources']); fail=[f"{s['site']}:{s['purpose'][:12]}:{s.get('error')}" for s in k['sources'] if s['status']!='ok']
    v=k.get('voice') or {}; m=k['media']
    t=k['log'][-1]['t']/1000 if k['log'] else 0
    print(f"{f[-9:-7]} {k['status']:5} {t:5.0f}s src {ok}/{len(k['sources'])} offers {len(k['offers']):2} voice {v.get('sampleSize',0):3} news {len((k.get('news') or {}).get('items',[]))} img {len(p.get('images',[]))} scene {'Y' if m.get('sceneUrl') else '-'} vid {'Y' if m.get('video') else '-'} beats {sum(b['state']=='done' for b in m.get('beats',[]) or [])}/{len(m.get('beats',[]) or [])} | {(p.get('name') or '')[:38]} | {p.get('price')} | {k.get('error') or ''} {fail[:3]}")

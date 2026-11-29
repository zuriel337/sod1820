import json,sys,statistics as st
rows=[json.loads(l) for l in open(sys.argv[1])]
ok=[r for r in rows if not r.get('err') and r.get('lcp_ms') and r['doc'] and r['doc']['status']==200 and r['doc']['had_low_backdrop']==1 and r['doc']['low_backdrop_after_transform']==(1 if r['variant']=='before' else 0)]
print(f"runs {len(rows)} valid {len(ok)} invalid {len(rows)-len(ok)}")
print("shas", {r['doc']['sourceSha'] for r in rows if r['doc']}, "entries", {r['doc']['entry'] for r in rows if r['doc']})
def q(xs,p):
  xs=sorted(xs); k=(len(xs)-1)*p; f=int(k); c=min(f+1,len(xs)-1); return round(xs[f]+(xs[c]-xs[f])*(k-f))
for url in dict.fromkeys(r['url'] for r in ok):
  print("\n", url[20:60])
  for m in ['lcp_ms','readable','backdrop_end','backdrop_reqstart']:
    line=[]
    for v in ['before','after']:
      xs=[]
      for r in ok:
        if r['url']!=url or r['variant']!=v: continue
        val={'lcp_ms':r['lcp_ms'],'readable':(r['t'] or {}).get('readable'),'backdrop_end':(r.get('backdrop_res') or {}).get('responseEnd'),'backdrop_reqstart':(r.get('backdrop_res') or {}).get('requestStart')}[m]
        if val is not None: xs.append(val)
      line.append(f"{v} n={len(xs)} med={round(st.median(xs)) if xs else None} range={min(xs) if xs else None}-{max(xs) if xs else None}")
    print(f"  {m:18} | "+" | ".join(line))
  bk=[r for r in ok if r['url']==url]; print("  lcp element backdrop:", sum(1 for r in bk if (r.get('lcp_last') or {}).get('backdrop')), "/", len(bk))

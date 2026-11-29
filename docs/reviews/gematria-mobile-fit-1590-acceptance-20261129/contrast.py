# Contrast of every sampled letter/value/sum: text colour vs the median of the real background pixels under its box (screenshot taken with the text transparent).
import json, re, sys, statistics
from PIL import Image
res = json.load(open(sys.argv[1])); dpr = 2
def lum(c):
    f = lambda x: (x/255)/12.92 if x/255 <= 0.03928 else (((x/255)+0.055)/1.055)**2.4
    return 0.2126*f(c[0]) + 0.7152*f(c[1]) + 0.0722*f(c[2])
def cr(a, b):
    la, lb = lum(a), lum(b); return (max(la, lb)+0.05)/(min(la, lb)+0.05)
fails = 0
for row in res:
    if row.get("error"): print("ERROR", row["theme"], row["width"], row["route"], row["method"]); fails += 1; continue
    worst = (99, None)
    for smp in row.get("samples", []):
        im = Image.open(smp["file"]).convert("RGB")
        for b in smp["boxes"]:
            m = re.findall(r"[\d.]+", b["color"]); fg = tuple(float(x) for x in m[:3]); a = float(m[3]) if len(m) > 3 else 1
            x0, y0 = int(b["x"]*dpr), int(b["y"]*dpr); x1, y1 = int((b["x"]+b["w"])*dpr), int((b["y"]+b["h"])*dpr)
            px = [im.getpixel((x, y)) for x in range(max(0,x0), min(im.width,x1), 2) for y in range(max(0,y0), min(im.height,y1), 2)]
            if not px: continue
            bg = tuple(statistics.median(p[i] for p in px) for i in range(3))
            fgb = tuple(fg[i]*a + bg[i]*(1-a) for i in range(3))
            c = cr(fgb, bg)
            if c < worst[0]: worst = (c, f'"{b["text"]}" {b["cls"]} {b["size"]}px w{b["weight"]} fg{tuple(round(v) for v in fgb)} bg{tuple(round(v) for v in bg)}')
    large = worst[1] and (float(re.search(r" ([\d.]+)px", worst[1]).group(1)) >= 24 or (float(re.search(r" ([\d.]+)px", worst[1]).group(1)) >= 18.66 and " w7" in worst[1] or " w8" in worst[1]))
    need = 3.0 if large else 4.5
    ok = worst[0] >= need
    if not ok: fails += 1
    row["pixelContrast"] = round(worst[0], 2); row["pixelContrastWorst"] = worst[1]
    print(f'{"PASS" if ok else "FAIL"} {row["theme"]:9} {row["width"]} {row["route"]:6} {row["method"]:13} {"long" if len(row["expr"])>15 else "tafretsi"} | min contrast {worst[0]:.2f}:1 (need {need}) {worst[1]}')
json.dump(res, open(sys.argv[1], "w"), ensure_ascii=False, indent=1)
print("FAILS", fails, "of", len(res))

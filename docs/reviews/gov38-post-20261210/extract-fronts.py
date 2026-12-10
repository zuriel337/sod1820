#!/usr/bin/env python3
# Extracts the exact front of every unit (title, symbols, context line, essence, caveat, leading calculations) from content.html into fronts.md.
import re, html
s = open('content.html', encoding='utf-8').read()
secs = re.findall(r'(<section id="[^"]+".*?</section>)', s, re.S)
def txt(x):
    x = re.sub(r'<a [^>]*>(.*?)</a>', r'\1', x); x = re.sub(r'<[^>]+>', '', x); return html.unescape(x).strip()
md = ["# החזיתות המדויקות של הפוסט (חילוץ אוטומטי מ־content.html)\n"]
for k, sec in enumerate(secs):
    uid = re.search(r'id="([^"]+)"', sec).group(1)
    title = txt(re.search(r'<h2[^>]*>(.*?)</h2>', sec, re.S).group(1))
    syms = [txt(m) for m in re.findall(r'<li data-sym="[^"]+">.*?<span>(.*?)</span></li>', sec, re.S)]
    pre = sec.split('<details')[0]
    ess = txt(re.search(r'<p data-map-essence="">(.*?)</p>', sec, re.S).group(1))
    st = re.search(r'<p class="g38-station"[^>]*><time>(.*?)</time><span class="g38-what">(.*?)</span>(?:<span class="g38-src">(.*?)</span>)?</p>', sec, re.S)
    date = (txt(st.group(1)) + ' · ' + txt(st.group(2)) + ((' [מקורות: ' + ', '.join(txt(x) for x in re.findall(r'<a [^>]*>.*?</a>', st.group(3), re.S)) + ']') if st.group(3) else '')) if st else ''
    hm = re.search(r'<p class="g38-hero">(.*?)</p>', sec, re.S)
    heros = ' | '.join(f"{b} ({txt(sm)})" for b, sm in re.findall(r'<b>(\d+)</b><small>(.*?)</small>', hm.group(1), re.S)) if hm else ''
    cm = re.search(r'<p><small>(.*?)</small></p>', pre, re.S); cau = txt(cm.group(1)) if cm else ''
    rows = []
    for e, m, v in re.findall(r'data-expression="([^"]+)" data-method="([^"]+)" data-method-version="1" data-result="(\d+)"', pre):
        rows.append(f"{html.unescape(e)} = {v}" + ("" if m == 'רגיל' else f" ({'משולש' if m == 'קדמי' else m})"))
    md.append(f"## {k}. {title}  `{uid}`")
    md.append(f"סמלים: {' · '.join(syms)}")
    if date: md.append(f"תחנת האירוע: {date}")
    if heros: md.append(f"מספרים גדולים: {heros}")
    md.append(f"אסנס: {ess}")
    if cau: md.append(f"הסתייגות בחזית: {cau}")
    ax = re.findall(r'<li><a class="g38-axis-link"[^>]*><time>(.*?)</time><span>(.*?)</span></a><a class="g38-axis-num"[^>]*>(\d+)</a></li>', sec, re.S)
    if ax: md.append("ציר: " + " | ".join(f"{t} {txt(x)} → {v}" for t, x, v in ax))
    if rows: md.append("שורות חישוב: " + " | ".join(rows))
    md.append("")
open('fronts.md', 'w', encoding='utf-8').write("\n".join(md))
print(len(secs), 'units')

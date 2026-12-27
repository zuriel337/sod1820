#!/usr/bin/env python3
"""lookup.json: for every value a method square can show, the phrases equal to it (for the window under the squares).

Reads only: the site's public, stable fn_number_lookup with the public anon key, one value at a time.
"""
import json, pathlib, re, time, urllib.request

here = pathlib.Path(__file__).resolve().parent
src = (here.parents[3] / 'src/lib/supabase.js').read_text()
KEY = re.search(r"SUPABASE_ANON\s*=\s*['\"](eyJ[^'\"]+)", src).group(1)
URL = 'https://linswmnnkjxvweumprav.supabase.co/rest/v1/rpc/fn_number_lookup'
PER_METHOD, TOTAL = 8, 60

data = json.loads((here / 'data.json').read_text())
values = set()
for numbers in data['numbers'].values():
    pool = numbers['pool']
    for key, state in numbers['states'].items():
        if key.endswith('|רגיל'):
            values.update(v for _, v in pool[state['methods']] if v)

out = here / 'lookup.json'
table = json.loads(out.read_text()) if out.exists() else {}
todo = sorted(v for v in values if str(v) not in table)
print('values', len(values), 'to read', len(todo), flush=True)
for i, value in enumerate(todo):
    body = json.dumps({'p_value': value, 'p_limit': 500, 'p_after_bid_id': None}).encode()
    request = urllib.request.Request(URL, data=body, headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'})
    with urllib.request.urlopen(request, timeout=60) as response:
        rows = json.load(response)
    seen, kept = {}, []
    for row in sorted(rows, key=lambda r: {'רגיל': 0, 'מילוי': 1, 'מסתתר': 1, 'ריבוע': 1, 'קדמי': 1}.get(r['method'], 2)):
        method, phrase = row['method'], row['phrase']
        if seen.get(method, 0) < PER_METHOD and len(kept) < TOTAL:
            seen[method] = seen.get(method, 0) + 1
            kept.append([phrase, method])
    # [phrases, whether the list was cut]
    table[str(value)] = [kept, len(kept) < len({(r['phrase'], r['method']) for r in rows}) or len(rows) >= 500]
    if i % 50 == 49:
        out.write_text(json.dumps(table, ensure_ascii=False, separators=(',', ':')))
        print(i + 1, flush=True)
    time.sleep(0.05)
out.write_text(json.dumps(table, ensure_ascii=False, separators=(',', ':')))
print('done', len(table), out.stat().st_size)

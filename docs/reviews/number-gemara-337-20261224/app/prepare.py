#!/usr/bin/env python3
"""capture-<n>.json (the real page's own data) -> data.json for the preview.

usage: python3 -I prepare.py <folder with capture-358.json and capture-1041.json>
Reads only: the captures, and fn_number_lookup with the public anon key for the values behind the method squares.
"""
import html, json, pathlib, re, sys, time, urllib.request

here = pathlib.Path(__file__).resolve().parent
captures = pathlib.Path(sys.argv[1])
src = (here.parents[3] / 'src/lib/supabase.js').read_text()
KEY = re.search(r"SUPABASE_ANON\s*=\s*['\"](eyJ[^'\"]+)", src).group(1)
URL = 'https://linswmnnkjxvweumprav.supabase.co/rest/v1/rpc/fn_number_lookup'
NUMBERS = (358, 1041)
# entity_collective_count('number', n), read on 24.12.2026: a cumulative count of researchers, not who is here now
RESEARCHERS = {358: 30, 1041: 4}
PER_METHOD, TOTAL = 8, 40

def lookup(value):
    body = json.dumps({'p_value': value, 'p_limit': 500, 'p_after_bid_id': None}).encode()
    req = urllib.request.Request(URL, data=body, headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=60) as r:
        rows = json.load(r)
    first = {'רגיל': 0, 'מילוי': 1, 'מסתתר': 1, 'ריבוע': 1, 'קדמי': 1}
    seen, kept = {}, []
    for row in sorted(rows, key=lambda r: first.get(r['method'], 2)):
        m = row['method']
        if seen.get(m, 0) < PER_METHOD and len(kept) < TOTAL:
            seen[m] = seen.get(m, 0) + 1
            kept.append([row['phrase'], m])
    return [kept, len({r['phrase'] for r in rows}), len(rows) >= 500]

def clean(t):
    return re.sub(r'\s+', ' ', t or '').strip()

out, values = {'numbers': {}}, set()
for n in NUMBERS:
    cap = json.loads((captures / f'capture-{n}.json').read_text())
    meta, per = {}, {}
    for key, st in cap['states'].items():
        phrase, method = key.split('|', 1)
        entry = per.setdefault(phrase, {'methods': None, 'traces': {}})
        for m in st['methods']:
            meta.setdefault(m['methodKey'], {k: m.get(k) for k in ('methodKey', 'displayLabel', 'label')})
        if method == 'רגיל':
            entry['methods'] = [[m['methodKey'], m.get('computedValue')] for m in st['methods']]
            entry['crossings'] = [{'partner': c['partner'], 'methods': [{'k': x['methodKey'], 'label': x['methodLabel'], 'value': x['value']} for x in c['methods']]} for c in st.get('crossings') or []]
            entry['meetings'] = [{'partner': c['partner'], 'methods': [{'k': x['methodKey'], 'label': x['methodLabel'], 'owner': x.get('owner')} for x in c['methods']]} for c in (st.get('meetings') or [])[:12]]
            values.update(v for _, v in entry['methods'] if v)
        if st.get('trace'):
            entry['traces'][method] = st['trace']
    first_state = cap['states'][cap['first']]
    regular = [e['phrase'] for e in first_state['expressions']]
    # the page loads the first phrases and asks for the rest on demand; the preview holds them all, in the same order first
    req = urllib.request.Request(URL.split('/rpc/')[0] + f'/gematria_words?select=phrase&ragil=eq.{n}&is_verified=eq.true&is_published=eq.true&order=phrase&limit=1000',
        headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY})
    with urllib.request.urlopen(req, timeout=60) as r:
        regular += [w['phrase'] for w in json.load(r) if w['phrase'] not in regular]
    # one list for "other methods": every phrase that reaches the number some other way, with the methods that get it there
    other = {}
    for fam in first_state.get('families') or []:
        if fam['k'] == 'רגיל':
            continue
        for p in fam['phrases']:
            if p not in regular:
                other.setdefault(p, []).append(fam['k'])
    net = cap['net']
    def body(name):
        return [r['body'] for r in net.get(name, []) if r['body'] not in (None, [], {})]
    # the same public reader the page uses, asked for this number only
    req = urllib.request.Request(URL.rsplit('/', 1)[0] + '/posts_by_number_strict', data=json.dumps({'num': n, 'lim': 30}).encode(),
        headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=60) as r:
        posts = [{'title': clean(html.unescape(p.get('title') or '')), 'date': (p.get('date') or '')[:10]} for p in json.load(r)]
    timeline = sorted({(t.get('at') or '')[:10] for t in first_state.get('timeline') or [] if t.get('at')})
    months = {}
    for t in first_state.get('timeline') or []:
        if t.get('at'):
            months[t['at'][:7]] = months.get(t['at'][:7], 0) + 1
    math = re.search(r'מספר במתמטיקה\n(.*?)\n(?:מספרים קשורים|ביטויים ושפות)', cap['text'], re.S)
    math_lines = [l for l in (clean(x) for x in (math.group(1) if math else '').split('\n')) if l]
    out['numbers'][n] = {
        'first': cap['first'].split('|')[0],
        'regular': regular, 'total': first_state.get('total') or len(regular),
        # a method family holds at most twelve phrases; then the number of other-method phrases is a lower bound
        'otherCapped': any(f['k'] != 'רגיל' and len(f['phrases']) >= 12 for f in first_state.get('families') or []),
        'other': [[p, ms] for p, ms in other.items()],
        'per': per, 'methodMeta': meta,
        'verses': [{'ref': v['ref'], 'text': v['text']} for v in first_state.get('anchorVerses') or []],
        'verseCount': first_state.get('verseCount') or 0,
        'anchor': (first_state.get('profile') or {}).get('anchor'),
        'sources': (first_state.get('pulse') or {}).get('sourceCount') or 0,
        'posts': posts,
        'months': sorted(months.items()), 'firstDay': timeline[0] if timeline else None, 'lastDay': timeline[-1] if timeline else None,
        'math': math_lines,
        'researchers': RESEARCHERS[n],
    }
    print(n, 'phrases', len(per), 'regular', len(regular), 'total', first_state.get('total'), 'other', len(other), 'posts', len(posts), 'verses', first_state.get('verseCount'), 'math', math_lines)

table_file = here / 'lookup.json'
table = json.loads(table_file.read_text()) if table_file.exists() else {}
todo = sorted(v for v in values if str(v) not in table)
print('values', len(values), 'to read', len(todo), flush=True)
for i, v in enumerate(todo):
    table[str(v)] = lookup(v)
    if i % 40 == 39:
        table_file.write_text(json.dumps(table, ensure_ascii=False, separators=(',', ':')))
    time.sleep(0.05)
table_file.write_text(json.dumps(table, ensure_ascii=False, separators=(',', ':')))
(here / 'data.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
print('data', (here / 'data.json').stat().st_size, 'lookup', table_file.stat().st_size)

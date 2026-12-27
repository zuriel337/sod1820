#!/usr/bin/env python3
"""capture-<n>.json (from capture.mjs) -> data.json, plus verses.json read with the site's public reader."""
import base64, html, io, json, re, sys, pathlib, urllib.request
here = pathlib.Path(__file__).resolve().parent
src = (here.parents[3] / 'src/lib/supabase.js').read_text()
KEY = re.search(r"SUPABASE_ANON\s*=\s*['\"](eyJ[^'\"]+)", src).group(1)
captures = pathlib.Path(sys.argv[1])
numbers, values = {}, {358, 878}
for n in (358, 878):
    cap = json.loads((captures / f'capture-{n}.json').read_text())
    pool, index, states, meta = [], {}, {}, {}
    def ref(v):
        k = json.dumps(v, ensure_ascii=False, sort_keys=True)
        if k not in index:
            index[k] = len(pool); pool.append(v)
        return index[k]
    for key, st in cap['states'].items():
        if st.get('value') is not None:
            values.add(st['value'])
        out = {}
        for f, v in st.items():
            if f == 'methods':
                # the fixed description of a method is stored once; each expression keeps only its values
                for m in v: meta.setdefault(m['methodKey'], {k: x for k, x in m.items() if k not in ('computedValue', 'dependencyRules', 'sourceOfTruth', 'definitionVersion', 'dependencyVersion')})
                out[f] = ref([[m['methodKey'], m.get('computedValue')] for m in v])
            elif isinstance(v, list):
                out[f] = ref({'l': [ref(x) for x in v]})
            else:
                out[f] = ref(v)
        states[key] = out
    deep = [h for h in cap['extra']['deep'] if not re.match(r'<h3|<div id="rf-biography"|<details id="rf-thread"|<details class="rf-prism"', h)]
    numbers[n] = {'first': cap['first'], 'pool': pool, 'states': states, 'methodMeta': meta, 'supplements': ''.join(deep)}
(here / 'data.json').write_text(json.dumps({'numbers': numbers}, ensure_ascii=False, separators=(',', ':')))
def verses(v):
    req = urllib.request.Request('https://linswmnnkjxvweumprav.supabase.co/rest/v1/rpc/fn_verses_by_gematria',
        data=json.dumps({'p_value': v, 'p_limit': 6}).encode(),
        headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=60) as r: data = json.load(r) or {}
    rows = [{'type': 'verse', 'ref': x['ref'].strip(), 'text': x['text'].strip(), 'label': x['ref'].strip() + ' — ' + x['text'].strip(), 'value': v, 'ragil': v, 'matchKind': 'verse_gematria'} for x in data.get('verses', []) if x.get('ref') and x.get('text')]
    return {'value': v, 'count': data.get('count', len(rows)), 'verses': rows}
out = {}
for v in sorted(x for x in values if isinstance(x, int)):
    try: out[v] = verses(v)
    except Exception as e: print('verses', v, e)
(here / 'verses.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
print({n: len(x['states']) for n, x in numbers.items()}, 'values', len(out))

# The parts of the live page below the number stage (lower.mjs), as a still picture: links are switched off and
# the few public thumbnails are embedded, because the preview cannot load anything from outside.
def embed(match):
    url = html.unescape(match.group(1))
    try:
        from PIL import Image
        with urllib.request.urlopen(url, timeout=60) as r:
            image = Image.open(io.BytesIO(r.read())).convert('RGB')
        image.thumbnail((560, 560))
        out = io.BytesIO(); image.save(out, 'JPEG', quality=72)
        return 'src="data:image/jpeg;base64,' + base64.b64encode(out.getvalue()).decode() + '"'
    except Exception as e:
        print('image', url.rsplit('/', 1)[-1], e); return 'src=""'
lower = json.loads((captures / 'lower.json').read_text())
still = {}
for n, part in lower.items():
    h = ''.join(part['html'])
    h = re.sub(r'<script.*?</script>', '', h, flags=re.S)
    h = re.sub(r' on[a-z]+="[^"]*"', '', h)
    h = h.replace(' loading="lazy"', '')
    h = re.sub(r' href="[^"]*"', ' data-off="1"', h)
    h = re.sub(r'src="(https://[^"]+)"', embed, h)
    still[n] = h
(here / 'lower-parts.json').write_text(json.dumps(still, ensure_ascii=False, separators=(',', ':')))
print('lower', {n: len(h) for n, h in still.items()})

#!/usr/bin/env python3
"""Read-only export of the public data the preview shows for 358 and 878.
Uses the site's public anon key (role anon), so only what a visitor can read is exported."""
import json, re, sys, pathlib, urllib.request, urllib.parse
repo = pathlib.Path(__file__).resolve().parents[4]
src = (repo / 'src/lib/supabase.js').read_text()
URL = 'https://linswmnnkjxvweumprav.supabase.co'
KEY = re.search(r"SUPABASE_ANON\s*=\s*['\"](eyJ[^'\"]+)", src).group(1)
def call(path, body=None):
    req = urllib.request.Request(URL + path, data=None if body is None else json.dumps(body).encode(),
        headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=60) as r: return json.load(r)
def rpc(name, args):
    try: return call('/rest/v1/rpc/' + name, args)
    except Exception as e:
        print('  miss', name, args, str(e)[:100], file=sys.stderr); return None
def get(q):
    try: return call('/rest/v1/' + q)
    except Exception as e:
        print('  miss', q[:80], str(e)[:100], file=sys.stderr); return []
out = {'numbers': {}, 'profiles': {}}
for n in (358, 878):
    rows = rpc('fn_number_lookup', {'p_value': n}) or []
    rows = [r for r in rows if r.get('is_verified')]
    words = get('gematria_words?select=phrase,lead_rank,visibility_tier,tags&ragil=eq.%d&is_verified=eq.true&is_published=eq.true&order=lead_rank.asc.nullslast,phrase.asc&limit=400' % n)
    out['numbers'][n] = {
        'rows': [{k: r.get(k) for k in ('method', 'phrase', 'source', 'category', 'dna_status', 'mathematical_family')} for r in rows],
        'words': words,
        'verses': rpc('fn_verses_by_gematria', {'p_value': n, 'p_limit': 30}) or [],
        'posts': rpc('posts_by_number_strict', {'num': n, 'lim': 12}) or [],
        'neighbors': rpc('number_neighbors', {'p_value': n, 'p_limit': 12}) or [],
        'zero': rpc('fn_zero_scale', {'p_value': n}),
        'anchors': get('number_anchors?select=value,category,fact,hint&value=eq.%d' % n),
    }
    print(n, 'rows', len(rows), 'regular words', len(words), 'verses', len(out['numbers'][n]['verses']), 'posts', len(out['numbers'][n]['posts']))
phrases = []
for n, d in out['numbers'].items():
    phrases += [w['phrase'] for w in d['words']] + [r['phrase'] for r in d['rows']]
phrases = list(dict.fromkeys(['משיח'] + phrases))
for p in phrases:
    prof = rpc('fn_method_profile', {'p_phrase': p, 'p_depth': 'value'})
    if prof: out['profiles'][p] = {r['method_key']: r['computed_value'] for r in prof}
    if p == 'משיח' and prof:
        out['methods'] = [{k: r.get(k) for k in ('method_key', 'display_label', 'category', 'mathematical_family', 'required_entitlement')} for r in prof]
print('profiles', len(out['profiles']), 'of', len(phrases))
pathlib.Path(__file__).with_name('data.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))

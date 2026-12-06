#!/usr/bin/env python3
# Builds the PROPOSED stored content of Post 5157 (Bennett). Nothing is written to the database.
# Reads BEFORE-stored-content-20261203.html, writes AFTER-proposed-content.html and changes.json (same folder).
import os, json, hashlib
D = os.path.dirname(os.path.abspath(__file__)) + '/'
B = 'https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/uploads/'
before = open(D + 'BEFORE-stored-content-20261203.html', encoding='utf8').read()
after = before
changes = []
sha = lambda s: hashlib.sha256(s.encode('utf8')).hexdigest()

def apply(note, old, new):
    global after
    assert after.count(old) == 1, (note, after.count(old))
    after = after.replace(old, new, 1)
    changes.append({'note': note, 'before': old, 'after': new})

# 1. The 2019 unit showed an image about the 2021 election (450 thousand envelopes, a 4.5M NIS car). Replaced with the 11.4.2019 report that names the ~1,400 votes.
old_img = ('<img src="' + B + '2021/03/mkvnyt-4.5.jpg" alt="צילום ארכיון בחירות 2021 וביאור רטרוספקטיבי על 2019" loading="lazy" decoding="async" '
           'style="max-width:100%;height:auto;border-radius:12px"><figcaption>תיעוד רטרוספקטיבי של עמיחי שנשמר בגלריה במרץ 2021.</figcaption>')
new_img = ('<img src="' + B + '2021/06/1400-kvlvt-bnt.jpg" alt="צילום כתבה מ־11.4.2019: בנט ושקד נדרשים כ־1,400 קולות כדי לעבור את אחוז החסימה" loading="lazy" decoding="async" '
           'style="max-width:100%;height:auto;border-radius:12px"><figcaption>צילום הכתבה מ־11.4.2019, מגלריית האתר.</figcaption>')
apply('Unit בחירות 2019: the image and its caption (the old one showed the 2021 election; the caption described that file). New: uploads/2021/06/1400-kvlvt-bnt.jpg (report of 11.4.2019, "כ־1,400 קולות")', old_img, new_img)

# 2. A rotating opening: the three stations the Post itself names in its first paragraph (1,400 votes, the 14th floor, 14,000 votes), shown at the start.
def slide(href, img, alt, num, cap, w, h):
    return (f'<div data-sod-rotator-slide><a href="#{href}"><img src="{B}{img}" alt="{alt}" width="{w}" height="{h}" decoding="async"></a>'
            f'<figcaption><b>{num}</b> {cap}</figcaption></div>')
rot = ('<figure data-sod-rotator="3" aria-label="שלוש התחנות: 1,400 קולות, הקומה ה־14 ו־14,000 קולות">'
       + slide('bennett-election-2019', '2021/06/1400-kvlvt-bnt.jpg', 'כתבה מ־11.4.2019: בנט ושקד נדרשים כ־1,400 קולות', '1,400', 'קולות · 11.4.2019', 725, 447)
       + slide('bennett-floor-14-2020', '2021/07/bnt-14.png', 'הקומה ה־14 במגדל בקריה, מתוך שיחה שנשמרה בגלריה', '14', 'הקומה ה־14 · 18.1.2020', 560, 432)
       + slide('bennett-election-2021', '2021/03/14000-bnt.jpg', 'דיווח מ־24.3.2021: בנט צריך לעבור ב־14,000 קולות את סער', '14,000', 'קולות · 24.3.2021', 1774, 511)
       + '</figure>\n')
anchor = '<section id="bennett-coalition-202612"'
apply('Rotating opening of three images (1,400 / 14 / 14,000), built only from images the Post already carries, placed after the first paragraph', anchor, rot + anchor)

open(D + 'AFTER-proposed-content.html', 'w', encoding='utf8').write(after)
json.dump({'beforeSha256': sha(before), 'afterSha256': sha(after), 'beforeChars': len(before), 'afterChars': len(after), 'changes': changes}, open(D + 'changes.json', 'w'), ensure_ascii=False, indent=1)
print(len(changes), 'changes;', sha(before), len(before), '->', sha(after), len(after))

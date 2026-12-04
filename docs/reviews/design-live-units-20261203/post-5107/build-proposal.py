#!/usr/bin/env python3
# Builds the PROPOSED stored content of Post 5107 (nothing is written to the database) and the exact change list.
import re, json, hashlib, sys
import os
D = os.path.dirname(os.path.abspath(__file__)) + '/'
before = open(D + 'BEFORE-stored-content-20261203.html', encoding='utf8').read()
after = before
changes = []

def sha(s): return hashlib.sha256(s.encode('utf8')).hexdigest()

def btn(value, method, expr):
    # The method name stays READABLE TEXT in the content for every method that is not regular gematria (round 9, ZURIEL 3.12.2026): after the number,
    # as <small class="sod29-gm">. Surfaces that do not use the reality-map layer (feed, search snippet, RSS, article-first, plain HTML) read
    # "phrase = N method"; the layer reuses this very element as its label, so it is never shown twice.
    label = '' if method == 'רגיל' else f' <small class="sod29-gm">{method}</small>'
    return (f'<button type="button" class="sod-numlink" data-gem="{value}" data-contextual-number-focus="true" '
            f'data-result="{value}" data-method="{method}" data-expression="{expr}">{value}</button>{label}')

def apply(group, old, new, note):
    global after
    assert after.count(old) == 1, (group, note, after.count(old))
    after = after.replace(old, new, 1)
    changes.append({'group': group, 'note': note, 'before': old, 'after': new})

# ---- Group A: the 17 lines approved in principle (regular gematria, verified against the canonical engine) ----
A = [
    ('משיח צדקינו', 618), ('דוד', 14), ('מחל', 78), ('שרשר', 1000), ('בינה', 67), ('יהוה', 26), ('הריון', 271),
    ('הבחירות', 631), ('מלך ישראל', 631), ('עופר וינטר', 631), ('נס נתניהו', 631), ('בן דוד', 66),
    ('ממשלת משיח בן דוד', 1234), ('התגלות השכינה', 1234),
    ('המשיח פועל במעשים', 1011), ('הגאלה תבא בהיסח הדעת', 1011), ('קץ זוהמת הנחש', 1011),
]
for phrase, value in A:
    pat = re.compile(r'<p style="([^"]*)">' + re.escape(f'{phrase} = {value}') + r'</p>')
    found = pat.findall(after)
    # "עופר וינטר = 631" is also a title line elsewhere: take only the equality line (exact "= 631")
    assert len(found) == 1, (phrase, value, len(found))
    style = found[0]
    old = f'<p style="{style}">{phrase} = {value}</p>'
    new = f'<p class="sod29-gematria-line" style="{style}">{phrase} = {btn(value, "רגיל", phrase)}</p>'
    apply('A', old, new, f'{phrase} = {value}: add the number carrier, method רגיל (engine regular = {value})')

# ---- Group B: lines whose method is not regular: method carried exactly as the engine and registry label it ----
def replace_line(group, phrase, value, method, note, extra_suffix=''):
    global after
    pat = re.compile(r'<p style="([^"]*)">' + re.escape(f'{phrase} = {value}') + extra_suffix + r'</p>')
    found = pat.findall(after)
    assert len(found) == 1, (phrase, len(found))
    style = found[0]
    old = re.search(r'<p style="' + re.escape(style) + r'">' + re.escape(f'{phrase} = {value}') + extra_suffix + r'</p>', after).group(0)
    new = f'<p class="sod29-gematria-line" style="{style}">{phrase} = {btn(value, method, phrase)}</p>'
    apply(group, old, new, note)

replace_line('B', 'חכמה', 271, 'משולש', 'חכמה = 271: method משולש (registry display label of the engine method kadmi; engine: kadmi = 271, regular = 73)')

# 1237 group: the engine's regular values are 871 / 893 / 844; 1237 is the method מסתתר (engine key misratar)
old = re.search(r'<p style="([^"]*)">רוסיה איראן סין ארהב = <span data-gem="1237">1237</span> מסתתר</p>', after)
style = old.group(1)
apply('B', old.group(0), f'<p class="sod29-gematria-line" style="{style}">רוסיה איראן סין ארהב = {btn(1237, "מסתתר", "רוסיה איראן סין ארהב")}</p>',
      'רוסיה איראן סין ארהב = 1237: the word "מסתתר" stays as readable text after the number (now a small label element) and is also carried in data-method (engine: misratar = 1237, regular = 871)')
for phrase, reg in (('התחלת הגאולה', 893), ('התגלות', 844)):
    old = re.search(r'<p style="([^"]*)">' + re.escape(phrase) + r' = <span data-gem="1237">1237</span></p>', after)
    apply('B', old.group(0), f'<p class="sod29-gematria-line" style="{old.group(1)}">{phrase} = {btn(1237, "מסתתר", phrase)}</p>',
          f'{phrase} = 1237: method מסתתר added as readable text and in data-method (engine: misratar = 1237, regular = {reg}); without it the line reads as regular gematria')
old = re.search(r'<p style="([^"]*)">גדעון איזנקוט ראש הממשלה = <span data-gem="1237">1237</span></p>', after)
apply('B', old.group(0), f'<p class="sod29-gematria-line" style="{old.group(1)}">גדעון איזנקוט ראש הממשלה = {btn(1237, "רגיל", "גדעון איזנקוט ראש הממשלה")}</p>',
      'גדעון איזנקוט ראש הממשלה = 1237: method רגיל (engine regular = 1237)')

# עופר וינטר: the two lines "עופר וינטר" + "מילוי = 1820" become one row "עופר וינטר = 1820" with method מילוי
m = re.search(r'(<p style="[^"]*">עופר וינטר</p>\n)(<p style="([^"]*)">מילוי = 1820</p>)', after)
old = m.group(0)
new = f'<p class="sod29-gematria-line" style="{m.group(3)}">עופר וינטר = {btn(1820, "מילוי", "עופר וינטר")}</p>'
apply('B', old, new, 'עופר וינטר / "מילוי = 1820" (the word מילוי is a method label, not a phrase to value: engine regular of "מילוי" = 96): one row, method מילוי (engine miluy = 1820)')

# בראשית: the value 2701 is the regular value of the whole verse; the place reference is בראשית א׳, א׳
old = re.search(r'<p style="([^"]*)">בראשית א׳, א׳ = 2701</p>', after)
new = (f'<p class="sod29-gematria-line" style="{old.group(1)}">בראשית ברא אלהים את השמים ואת הארץ = {btn(2701, "רגיל", "בראשית ברא אלהים את השמים ואת הארץ")}</p>'
       f'<p style="text-align:center!important;font-size:.85rem;opacity:.7;margin:0 0 4px">בראשית א׳, א׳</p>')
apply('B', old.group(0), new, 'בראשית א׳, א׳ = 2701: the expression is the verse (engine regular = 2701); בראשית א׳, א׳ is the place reference (the engine value of the reference text itself is 915). WORDING CHANGE, needs your explicit approval')

# משיח י-הוה: the phrase is the expression, משולש is the method (engine kadmi = 1437; regular = 384); spelling kept
old = re.search(r'<p style="([^"]*)">משיח י-הוה — משולש = 1437</p>', after)
apply('B', old.group(0), f'<p class="sod29-gematria-line" style="{old.group(1)}">משיח י-הוה = {btn(1437, "משולש", "משיח י-הוה")}</p>',
      'משיח י-הוה — משולש = 1437: the method word stays as readable text after the number and in data-method; only the separator dash before it is dropped (engine kadmi = 1437, regular = 384); the spelling י-הוה is kept')

# the first triplet: expression / method / result are one record
m = re.search(r'(<p style="([^"]*)"><b>הביטוי:</b> ימין ושמאול תפרצי</p>\n<p style="[^"]*"><b>השיטה:</b> מילוי</p>\n<p style="[^"]*"><b>התוצאה:</b> <span data-gem="2026">2026</span></p>)', after)
apply('B', m.group(1), f'<p class="sod29-gematria-line" style="{m.group(2)}">ימין ושמאול תפרצי = {btn(2026, "מילוי", "ימין ושמאול תפרצי")}</p>',
      'הביטוי / השיטה / התוצאה (ימין ושמאול תפרצי · מילוי · 2026): one row, method מילוי (engine miluy = 2026). The spelling שמאול is kept (שמאל gives miluy 2004). The labels "הביטוי / השיטה / התוצאה" are structure labels and are not kept')

# the second triplet: תפרצי בתשפז · ריבוע · 5787. Verified read-only with the canonical function public.fn_ribua('תפרצי בתשפז') = 5787 (registry method "ריבוע")
m = re.search(r'(<p style="([^"]*)"><b>הביטוי:</b> תפרצי בתשפז</p>\n<p style="[^"]*"><b>השיטה:</b> ריבוע</p>\n<p style="[^"]*"><b>התוצאה:</b> <span data-gem="5787">5787</span></p>)', after)
apply('B', m.group(1), f'<p class="sod29-gematria-line" style="{m.group(2)}">תפרצי בתשפז = {btn(5787, "ריבוע", "תפרצי בתשפז")}</p>',
      'הביטוי / השיטה / התוצאה (תפרצי בתשפז · ריבוע · 5787): one row, method ריבוע (canonical fn_ribua = 5787; the nine-method gematria_api does not return this method, the registry lists it as ריבוע). The labels are structure labels and are not kept; the method name stays as readable text')

open(D + 'AFTER-proposed-content.html', 'w', encoding='utf8').write(after)
json.dump({'beforeSha256': sha(before), 'afterSha256': sha(after), 'beforeChars': len(before), 'afterChars': len(after), 'changes': changes}, open(D + 'changes.json', 'w'), ensure_ascii=False, indent=1)
print('changes', len(changes), 'before', sha(before), len(before), 'after', sha(after), len(after))

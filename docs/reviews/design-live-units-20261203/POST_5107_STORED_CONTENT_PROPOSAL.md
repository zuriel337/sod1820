# Post 5107 (elections master) — stored-content adaptation PROPOSAL (not applied)

Status: **PROPOSAL ONLY · nothing was written to `posts`.** Any write needs ZURIEL's separate, exact approval (CLAUDE.md §0.4 / §11).
Governing: `publishing_conventions` "LIVE CONTENT UNITS · REALITY-MAP SERIES" · Design V2 §14.14 · Design V2 §10 (Hero).
Evidence date: 3.12.2026. Read-only: `posts.id=5107` content (27,600 chars) and the canonical `public.gematria_api` (same source as the engine; nothing computed locally).

## What already works on 5107 without any content change

- It is a reality-map series Post (`series_tag`), so the Hero (numeric, focal "26") and the shared live-units transform apply. Nine units are marked.
- Every authored node survives: 41 `data-gem` numbers, the `p.sod29-post-equality` lines (expression and result are already two separate clickable buttons with a shared `data-fam`), blockquotes, the inline calculator, the nine units' centred titles.
- Centring is already in the stored inline styles; the transform and CSS add family colour and the unit frame.

## What the standard needs and the stored content does not carry

The standard (one expression per centred line; each expression and its result clickable **separately**, with the exact method) cannot be derived by the display layer for the **22 plain-text lines** of the form `phrase = N`. They have no `data-result`/`data-method`, so the display would have to *assume* a method. The transform deliberately computes and assumes nothing (V2 §14.14), so these lines stay as authored until the content carries the method.

Proposed per-line change (wording unchanged; only markup is added: the number/expression become the same `data-contextual-number-focus` carriers used elsewhere in this Post):

| # | Stored line | Canonical regular (gematria_api) | Proposal |
|---|---|---|---|
| 1 | משיח צדקינו = 618 | 618 | mark as רגיל |
| 2 | דוד = 14 | 14 | mark as רגיל |
| 3 | מחל = 78 | 78 | mark as רגיל |
| 4 | שרשר = 1000 | 1000 | mark as רגיל |
| 5 | בינה = 67 | 67 | mark as רגיל |
| 6 | יהוה = 26 | 26 | mark as רגיל |
| 7 | הריון = 271 | 271 | mark as רגיל |
| 8 | הבחירות = 631 | 631 | mark as רגיל |
| 9 | מלך ישראל = 631 | 631 | mark as רגיל |
| 10 | עופר וינטר = 631 | 631 | mark as רגיל |
| 11 | נס נתניהו = 631 | 631 | mark as רגיל |
| 12 | בן דוד = 66 | 66 | mark as רגיל |
| 13 | ממשלת משיח בן דוד = 1234 | 1234 | mark as רגיל |
| 14 | התגלות השכינה = 1234 | 1234 | mark as רגיל |
| 15 | המשיח פועל במעשים = 1011 | 1011 | mark as רגיל |
| 16 | הגאלה תבא בהיסח הדעת = 1011 | 1011 | mark as רגיל |
| 17 | קץ זוהמת הנחש = 1011 | 1011 | mark as רגיל |

**Six lines where the stored value is NOT the regular value — I will not mark them as regular. Each needs your decision on the exact method/wording:**

| # | Stored line | Stored | Canonical regular | Note |
|---|---|---|---|---|
| A | חכמה = 271 | 271 | 73 | 271 is not the regular value of "חכמה". Which method, or is this a deliberate pairing with הריון? |
| B | בראשית א׳, א׳ = 2701 | 2701 | 915 | looks like a triangular/other-method value of a verse reference; method name needed |
| C | מילוי = 1820 | 1820 | 96 | "מילוי" here is a method label for עופר וינטר (canonical מילוי = 1820), not a phrase to be valued; suggest relabelling the line as "עופר וינטר · מילוי = 1820" |
| D | משיח י-הוה — משולש = 1437 | 1437 | 384 (regular of "משיח י-הוה") | method is triangular (משולש); the phrase, not the method, should be the clickable expression |
| E | 10.11.2026 — יום השבעת הכנסת ה־26 = 1011 | 1011 | n/a (date line) | a date plus a description; propose a separate date carrier and a phrase carrier |
| F | the "הביטוי / השיטה / התוצאה" triplet in the first unit (ימין ושמאול תפרצי · מילוי · 2026) | 2026 | — | three lines for one record; propose one line "ימין ושמאול תפרצי = 2026" with "מילוי" small below. The interactive ELS-style calculator beneath it stays untouched |

## What I did NOT do

- No write to `posts`, no migration, no schema or flag change.
- No claim that any line is verified for display until the markup exists and the Post is read back in a browser (mobile + desktop, three themes) after an approved write.
- The "שבילי שפה" structure, categories and attributions are not touched.

## Exact approval I would need to apply it

"Approve updating `posts.id=5107` content: add method markup to lines 1–17 as listed; apply the wording for A–F as you decide above; no other text change." After the write: read back from the live record, compare the text of the Post before/after (no word, number or link lost), and re-check in the browser.

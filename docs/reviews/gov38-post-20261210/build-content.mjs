#!/usr/bin/env node
// Government 38 post: stored-content generator (PROPOSAL, not published). Revision 2: event-station order + source coverage.
// Every gematria row below is declared once here (expression, method, value) and is then re-checked against the live
// canonical engine by engine-check.sql (generated from rows.json). This file computes NO gematria itself.
// Usage: node build-content.mjs  ->  content.html, rows.json
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const SYM = JSON.parse(readFileSync(join(here, "symbols.json"), "utf8"));

// Owner-approved post symbol library (10.12.2026): name, display label, colour. Display labels on existing entities only, no new category.
const SYMBOLS = {
  "crown": ["הכתר", "#D4AF37"], "circle-dot": ["סוד האחד", "#F6E27A"], "arrow-left-right": ["סוד ההיפוך", "#83BCFF"],
  "contrast": ["סוד ההפכים", "#F6E27A"], "sprout": ["סוד הצמח", "#8FD4AA"], "waves": ["תדר המשיח", "#C7A7FF"],
  "clock": ["סוד הזמן", "#83BCFF"], "calendar-days": ["חגים ומועדים", "#E6D5A0"], "book-open": ["תורה", "#E6D5A0"],
  "grid-3x3": ["צפונות בתורה", "#65D6D0"], "languages": ["שבילי שפה", "#83BCFF"], "shapes": ["מחקר מרחבי", "#C7A7FF"],
  "map-pin": ["מקומות", "#65D6D0"], "globe": ["תיעוד אירועים", "#65D6D0"],
  // method-family symbols (prism), reused where a method carries the hint
  "layers": ["פנימיות ועומק", "#8FD4AA"], "scan-line": ["הנסתר שבין האותיות", "#C7A7FF"],
};

const METHOD_LABEL = { "רגיל": "רגיל", "מילוי": "מילוי", "מסתתר": "מסתתר", "קדמי": "משולש", "סידורי": "סידורי", "אתבש": "אתבש", "מילוי בלבד": "מילוי בלבד" };
const rows = []; // every declared calculation, for the engine re-check

const n = (v, text = String(v)) => `<a href="/number/${v}" data-gem="${v}">${text}</a>`;
const enc = (s) => encodeURIComponent(s);
let rowSeq = 0;
function row(unit, expression, method, value) {
  rowSeq += 1;
  const id = `${unit}-r${rowSeq}`;
  rows.push({ id, unit, expression, method, value });
  const label = METHOD_LABEL[method];
  const href = `/number/${value}?focus=${enc(expression)}&amp;method=${enc(method)}`;
  const aria = `${expression} שווה ${value}, ${method === "רגיל" ? "גימטריה רגילה" : label}`;
  return `<p class="reading-calculation-row"><a id="${id}" href="${href}" data-expression="${expression}" data-method="${method}" data-method-version="1" data-result="${value}" data-reading-calculation="${value}" aria-label="${aria}"><b dir="rtl">${expression}</b><span aria-hidden="true">=</span><strong>${value}</strong><small>${label}</small></a></p>`;
}
const rowsBlock = (list) => list.join("");
const ext = (label, url) => `<a href="${url}" rel="noopener noreferrer">${label}</a>`;

function symbols(list) {
  const items = list.map((name) => {
    const [label] = SYMBOLS[name];
    return `<li data-sym="${name}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${SYM[name]}</svg><span>${label}</span></li>`;
  }).join("");
  return `<ul class="g38-syms" aria-label="סמלי היחידה">${items}</ul>`;
}

// The event station that opens every unit: when, what happened, and where it is reported.
function station({ date, text, sources = [], background = false }) {
  const src = sources.length ? `<span class="g38-src">מקורות: ${sources.map(([l, u]) => ext(l, u)).join(" · ")}</span>` : "";
  return `<p class="g38-station"${background ? ' data-background="true"' : ""}><time>${date}</time><span class="g38-what">${text}</span>${src}</p>`;
}
// Large numbers that come out of the event (5112 standard): each is a link to the number page.
function hero(list) {
  return `<p class="g38-hero">${list.map(([v, label]) => `<a class="g38-big" href="/number/${v}" data-gem="${v}"><b>${v}</b><small>${label}</small></a>`).join("")}</p>`;
}

function unit({ id, title, syms, stationHtml = "", heroHtml = "", essence, caution, front = "", depth }) {
  return `<section id="${id}" data-sod-unit="${id}" dir="rtl" aria-labelledby="${id}-title">
<h2 id="${id}-title" data-sod-role="title" data-source-heading="true">${title}</h2>
${syms ? symbols(syms) : ""}${stationHtml}${heroHtml}
<p data-map-essence="">${essence}</p>${caution ? `\n<p><small>${caution}</small></p>` : ""}${front ? `\n${front}` : ""}
<details data-map-depth=""><summary>הרחבה</summary><div data-reading-unit-content>
${depth}
</div></details></section>`;
}

const css = `<style>
.g38-syms{display:flex;flex-wrap:wrap;justify-content:center;gap:.3rem .95rem;list-style:none;margin:.2rem auto .55rem;padding:0}
.g38-syms li{display:inline-flex;align-items:center;gap:.38rem;min-block-size:28px;font-size:.82rem;line-height:1.2;color:color-mix(in srgb,var(--sym) 28%,var(--s29-ink,currentColor))}
html[data-theme-2029="dark"] .g38-syms li{color:var(--sym)}
.g38-syms svg{inline-size:1.3rem;block-size:1.3rem;flex:none}
${Object.entries(SYMBOLS).map(([k, [, c]]) => `.g38-syms [data-sym="${k}"]{--sym:${c}}`).join("\n")}
.g38-station{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:center;gap:.15rem .7rem;margin:.3rem auto .4rem;max-inline-size:44rem;font-size:1rem;line-height:1.6;text-align:center}
.g38-station time{font-weight:800;font-variant-numeric:tabular-nums;color:var(--s29-brand-gold,#D4AF37)}
.g38-station .g38-what{font-weight:600}
.g38-station[data-background] time::after{content:" · רקע";font-weight:500;font-size:.85em;opacity:.8}
.g38-station .g38-src{flex-basis:100%;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:0 .35rem;font-size:.88rem;color:var(--s29-muted,inherit)}
.g38-station .g38-src a{display:inline-flex;align-items:center;min-block-size:44px;padding-inline:.3rem}
.g38-hero{display:flex;flex-wrap:wrap;justify-content:center;gap:.2rem 1.6rem;margin:.2rem auto .5rem}
.g38-big{display:inline-flex;flex-direction:column;align-items:center;min-block-size:44px;min-inline-size:44px;text-decoration:none;line-height:1}
.g38-big b{font-size:clamp(3.2rem,14vw,6rem);font-weight:900;line-height:.95;font-variant-numeric:tabular-nums}
.g38-big small{margin-top:.2rem;font-size:.86rem;font-weight:600;opacity:.85}
.g38-axis{list-style:none;margin:.6rem auto;padding:0;display:grid;gap:.15rem;max-inline-size:40rem}
.g38-axis li{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:.3rem .8rem;border-inline-start:3px solid var(--s29-brand-gold,#D4AF37)}
.g38-axis-link{display:flex;flex-direction:column;min-block-size:44px;justify-content:center;text-decoration:none}
.g38-axis-link time{font-weight:800;font-variant-numeric:tabular-nums;color:var(--s29-brand-gold,#D4AF37)}
.g38-axis-num{display:inline-flex;align-items:center;min-block-size:44px;min-inline-size:44px;font-size:clamp(1.9rem,8vw,2.8rem);font-weight:900;text-decoration:none;font-variant-numeric:tabular-nums}
.g38-back{display:flex;flex-wrap:wrap;justify-content:center;gap:0 1rem;font-size:.92rem}
.g38-back a{display:inline-flex;align-items:center;min-block-size:44px}
.g38-ref{display:flex;flex-wrap:wrap;gap:0 .9rem}
.g38-ref a,[data-reading-unit-content] p a[href^="http"],[data-reading-unit-content] p a[href^="/post/"]{display:inline-flex;align-items:center;min-block-size:44px}
[data-sod-unit] p a[data-gem]:not(.g38-big){position:relative}
[data-sod-unit] p a[data-gem]:not(.g38-big)::after{content:"";position:absolute;inset-block:-.75em;inset-inline:-.3em}
@media (forced-colors:active){.g38-syms li{color:CanvasText}}
</style>`;

// ───────────────────────── units ─────────────────────────
const U = [];

const SRC = {
  ynet: ["ynet", "https://www.ynet.co.il/news/blogs/article/rkrwum00gxe"],
  globes: ["גלובס", "https://www.globes.co.il/news/article.aspx?did=1001567003"],
  toi: ["טיימס אוף ישראל", "https://www.timesofisrael.com/liveblog-december-10-2026/"],
  aljaz: ["אל־ג׳זירה", "https://www.aljazeera.com/news/2026/12/10/israels-gadi-eisenkot-wins-confidence-vote-ousting-netanyahu-as-pm"],
  calcalist: ["כלכליסט", "https://www.calcalist.co.il/local_news/article/rjxrhymxqx"],
  mako6: ["מאקו", "https://www.mako.co.il/news-politics/2026_q4/Article-13e0dadc70a42a1032.htm"],
  n13: ["חדשות 13", "https://www.13tv.co.il/item/news/politics/politics/w0ozu-905494665/"],
  kn17: ["הודעת דוברות הכנסת", "https://main.knesset.gov.il/News/PressReleases/pages/press17.11.26a.aspx"],
  kn19: ["הודעת הכנסת על בחירת היו״ר", "https://main.knesset.gov.il/News/PressReleases/Pages/PRESS19.11.26FF.aspx"],
  ih: ["ישראל היום", "https://www.israelhayom.co.il/news/politics/article/21872648"],
  kikar: ["כיכר השבת", "https://www.kikar.co.il/political-news/matan-kahana-elected-knesset-speaker-66-votes"],
  results: ["תוצאות הבחירות באתר הכנסת", "https://main.knesset.gov.il/EN/mk/Pages/ElectionsResults26.aspx"],
  idf: ["אתר צה״ל, הרמטכ״לים לשעבר", "https://www.idf.il/en/mini-sites/past-chiefs-of-staff/lt-gen-gadi-eisenkot-2015-2019"],
  mfa: ["משרד החוץ, פרופיל", "https://embassies.gov.il/MFA/AboutIsrael/state/Personalities/Pages/Gadi-Eisenkot.aspx"],
  hebcal: ["לוח פרשות השבוע", "https://www.hebcal.com/sedrot/miketz-20261212"],
};

// 0. The event axis: all stations in order, each with the number that comes out of it.
U.push(unit({
  id: "g38-axis", title: "ציר האירועים: מהבחירות ועד הנר השביעי", syms: ["globe", "clock"],
  essence: `חמש תחנות בדרך לממשלה ה־38, ובכל אחת מספר שיוצא מהאירוע עצמו: ${n(44)} ימים מהבחירות עד ההשבעה, ${n(66)} קולות ליושב ראש הכנסת, ${n(612)} ביום ההודעה, ${n(38)} ו־${n(112)} ביום ההשבעה, וזאת חנוכה בשבת.`,
  front: `<ol class="g38-axis">
<li><a class="g38-axis-link" href="#g38-time-44"><time>27.10</time><span>בחירות לכנסת ה־26</span></a><a class="g38-axis-num" href="/number/44" data-gem="44" aria-label="44 ימים עד ההשבעה">44</a></li>
<li><a class="g38-axis-link" href="#g38-speaker-66-566"><time>17.11</time><span>מתן כהנא נבחר ליושב ראש הכנסת, 66 קולות</span></a><a class="g38-axis-num" href="/number/66" data-gem="66" aria-label="66 קולות">66</a></li>
<li><a class="g38-axis-link" href="#g38-announce-612"><time>6.12</time><span>איזנקוט לנשיא: עלה בידי להרכיב ממשלה</span></a><a class="g38-axis-num" href="/number/612" data-gem="612" aria-label="612">612</a></li>
<li><a class="g38-axis-link" href="#g38-event"><time>10.12</time><span>הצבעת אמון והשבעת הממשלה ה־38</span></a><a class="g38-axis-num" href="/number/38" data-gem="38" aria-label="38">38</a></li>
<li><a class="g38-axis-link" href="#g38-time-44"><time>12.12</time><span>זאת חנוכה, פרשת מקץ</span></a><a class="g38-axis-num" href="/number/89" data-gem="89" aria-label="חנוכה 89">89</a></li>
</ol>
<p class="g38-back"><span>ברקע:</span><a href="#g38-joseph-david-66-156">גיל 66</a><a href="#g38-david-14-41">41 שנות שירות ורמטכ״ל 21</a></p>`,
  depth: `<p><b>המקורות לכל תחנה:</b></p>
<p>27.10: ${ext(...SRC.results)}. הכנסת ה־26 הושבעה ב־10.11.2026, אירוע נפרד מהשבעת הממשלה.</p>
<p>17.11: ${ext(...SRC.kn17)} · ${ext(...SRC.kn19)} · ${ext(...SRC.ih)} · ${ext(...SRC.kikar)}.</p>
<p>6.12: ${ext(...SRC.calcalist)} · ${ext(...SRC.mako6)} · ${ext(...SRC.n13)}.</p>
<p>10.12: ${ext(...SRC.ynet)} · ${ext(...SRC.globes)} · ${ext(...SRC.toi)} · ${ext(...SRC.aljaz)}.</p>
<p>12.12: ${ext(...SRC.hebcal)}.</p>
<p>רקע: ${ext(...SRC.idf)} · ${ext(...SRC.mfa)}.</p>
<p>מי שפותח כל תחנה מוצא בראשה מה קרה ומתי, אחר כך את המספרים שיצאו ממנה, ורק אחר כך את החישוב. הפירוט המלא בהרחבה של כל יחידה.</p>`,
}));

// 1. The event comes first (10.12).
U.push(unit({
  id: "g38-event", title: "הממשלה ה־38 הושבעה", syms: ["globe", "calendar-days"],
  stationHtml: station({ date: "10.12.2026 · חמישי", text: "הכנסת ה־26 אישרה את הממשלה ה־38 בראשות גדי איזנקוט, 58 בעד ו־50 נגד, והממשלה הושבעה מיד אחר כך.", sources: [SRC.ynet, SRC.globes, SRC.toi, SRC.aljaz] }),
  heroHtml: hero([[38, "הממשלה"]]),
  essence: `זה היה ליל נר שביעי של חנוכה: אחרי השקיעה נכנס א׳ בטבת תשפ״ז, ראש חודש. המספר ${n(38)}, מספר הממשלה, חוזר בכל רמז כאן.`,
  caution: "שעת ההשבעה, 22:51, מדווחת בגלובס בלבד. תוצאות ההצבעה מובאות לפי דיווחי העיתונות; בפרוטוקול הרשמי של הכנסת לא עיינו.",
  depth: `<p><b>עובדה, דווחה בכמה מקורות:</b> ההצבעה בכנסת ב־10.12.2026, 58 בעד מול 50 נגד, ואיזנקוט ראש הממשלה ה־15 בראש הממשלה ה־38.</p>
<p><b>עובדה, דווחה בהבדל:</b> מספר הנמנעים, 11 לפי גלובס ו־12 לפי דיווח אחר. לא הוכרע.</p>
<p><b>עובדה, דווחה במקור אחד:</b> שעת ההשבעה, 22:51 (גלובס). המועד העברי של ההשבעה נגזר ממנה ולכן תלוי בה.</p>
<p><b>חישוב לוח:</b> ביום חמישי 10.12.2026, ל׳ בכסלו תשפ״ז (ראש חודש), לפני השקיעה. אחרי השקיעה נכנס א׳ בטבת, וכך גם הנר השביעי. ב־11.12 מדליקים את הנר השמיני לפני כניסת השבת, וב־12.12, ב׳ בטבת, חל זאת חנוכה בפרשת מקץ. התאריכים חושבו בלוח העברי.</p>
<p><b>הבחנה:</b> השבעת הכנסת ה־26, שנבחרה ב־27.10.2026, היא אירוע אחר. כאן מדובר בהצבעת האמון ובהשבעת הממשלה ב־10.12.</p>`,
}));

// 1b. Context: Zot Chanukah.
U.push(unit({
  id: "g38-chanukah", title: "לקראת זאת חנוכה: סוד הניצחון וההפכים", syms: ["calendar-days", "contrast"],
  stationHtml: station({ date: "12.12.2026 · שבת, ב׳ בטבת", text: "זאת חנוכה, יום השיא של החג, בפרשת מקץ.", sources: [SRC.hebcal] }),
  essence: "ההשבעה נערכה בלילה השביעי של חנוכה, ובעוד יומיים מגיעה זאת חנוכה: בשיא החג כל הנרות מאירים, ובמרכזו ניצחון המכבים, מעטים מול רבים ואור מול חושך.",
  caution: "הקישור לאקטואליה רעיוני בלבד. הוא אינו מזהה מפלגה או גוש עם אור או עם חושך.",
  depth: `<p><b>פרשנות:</b> חנוכה מציגה את ההיפוך המרכזי של הפוסט: מה שנראה חלש מנצח, ומה שנראה הפוך מתברר כישר. הקריאה הזאת היא של בעל האתר ואינה קביעה על האירוע.</p>
<p><b>איך קוראים כאן:</b> עובדה היא מה שדווח והתרחש. חישוב הוא הערך שמחזירה לביטוי גימטריה בשיטה מוגדרת. פרשנות היא החיבור ביניהם, והיא נשארת פרשנות. בכל יחידה השכבות מסומנות.</p>`,
}));

// 1c. The system's words, in the owner's voice (niqqud added, wording untouched).
U.push(unit({
  id: "g38-system-word", title: "דבר המערכת", syms: ["crown", "contrast"],
  stationHtml: station({ date: "בדבריו של צוריאל", text: "נוסח המקור, נוספו ניקוד ופיסוק בלבד." }),
  essence: `<q>יְמֵי בִינָה, יְמֵי שְׁמוֹנָה, קָבְעוּ שִׁיר וּרְנָנִים, מִתּוֹךְ שִׁיר הַחֲנֻכָּה. בִּינָה, גִּימַטְרִיָּה ${n(67)}. זֶה הָיָה הַכֹּחַ שֶׁל גּוּשׁ הַשִּׁנּוּי. יְמֵי בִינָה מְלַמְּדִים אוֹתָנוּ שֶׁגַּם מַה שֶּׁנִּרְאֶה הָפוּךְ, בַּגְּאֻלָּה הַכֹּל יָשָׁר. וְלֹא סְתָם שֵׁם מִפְלַגְתּוֹ שֶׁל אֵייזֶנְקוֹט ״יָשָׁר״. יֵשׁ כַּאֵלֶּה שֶׁרוֹאִים אֶת זֶה כְּהָפוּךְ, וְיֵשׁ כָּאֵלּוּ שֶׁרוֹאִים אֶת זֶה כְּיָשָׁר. הַכֹּל אֱמֶת בַּגְּאֻלָּה. עוֹלָם הָפוּךְ רָאִיתִי: מַה שֶּׁנִּרְאֶה יָשָׁר נַעֲשָׂה הָפוּךְ, מַה שֶּׁנִּרְאֶה הָפוּךְ נַעֲשָׂה יָשָׁר, כְּדֵי לְהָבִין שֶׁיֵּשׁ כֹּחַ אֶחָד שֶׁמְּנַהֵל אֶת כָּל הַמְּצִיאוּת, וְזֶה הַבּוֹרֵא…</q>`,
  caution: "הערת דיוק: 67 כאן הוא ערך הגימטריה של ״בינה״. 67 הוא גם מספר חברי הכנסת שהסיעות שלהם המליצו על איזנקוט לנשיא בתחילת נובמבר, והוא אינו תוצאת ההצבעה בכנסת (58 מול 50).",
  front: rowsBlock([row("g38-system-word", "בינה", "רגיל", 67), row("g38-system-word", "ישר", "רגיל", 510)]),
  depth: `<p><b>מקור הדברים:</b> דברי בעל האתר, בנוסח המקורי. נוספו ניקוד ופיסוק, בלי שינוי מילים.</p>
<p><b>מעוז צור:</b> בפיוט נאמר ״בְּנֵי בִינָה, יְמֵי שְׁמוֹנָה קָבְעוּ שִׁיר וּרְנָנִים״. בדברי המערכת נאמר ״ימי בינה״. הנוסח של בעל האתר נשמר כפי שנאמר, והציטוט המדויק של הפיוט מובא כאן כדי להבחין בין הפרשנות לנוסח המקורי.</p>
<p><b>עובדה:</b> איזנקוט עומד בראש מפלגה בשם ״ישר״, והמפלגה זכתה ב־21 מנדטים (לפי אל־ג׳זירה).</p>
<p><b>חישוב:</b> בינה = ${n(67)} ו־ישר = ${n(510)} בגימטריה רגילה.</p>
<p><b>עובדה על 67:</b> לפי הדיווחים, בתחילת נובמבר המליצו על איזנקוט סיעות שמייצגות 67 חברי כנסת, מול 46 שהמליצו על נתניהו. יהדות התורה (7) לא המליצה על איש. אלה המלצות לנשיא ולא קולות בהצבעת האמון, ולא מנדטים של גוש אחד.</p>`,
}));

// 2. Secret of the sprout (10.12).
U.push(unit({
  id: "g38-sprout-138", title: "סוד הצמח והממשלה ה־38", syms: ["sprout", "book-open", "globe"],
  stationHtml: station({ date: "10.12.2026", text: "איזנקוט נכנס לראשות הממשלה ה־38. בפסוק על עליית יוסף לשלטון, בראשית מא,מ: ״רק הכסא אגדל ממך״.", sources: [SRC.ynet, SRC.aljaz] }),
  heroHtml: hero([[38, "אגדל"], [138, "אגדל ממך = צמח"]]),
  essence: `הממשלה ה־38 הוקמה כשפרעה אומר ליוסף ״אגדל ממך״: אגדל = ${n(38)}, מספר הממשלה, ואגדל ממך = ${n(138)} = צמח = מנחם. זה רמז אחד סביב עליית יוסף לשלטון, לא ארבע ראיות עצמאיות.`,
  front: rowsBlock([row("g38-sprout-138", "אגדל", "רגיל", 38), row("g38-sprout-138", "אגדל ממך", "רגיל", 138), row("g38-sprout-138", "צמח", "רגיל", 138), row("g38-sprout-138", "מנחם", "רגיל", 138)]),
  depth: `<p><b>עובדה:</b> הממשלה היא ה־38 במניין הממשלות. זה מספר סידורי ולא גימטריה. הפסוק, בראשית מא,מ: ״רַק הַכִּסֵּא אֶגְדַּל מִמֶּךָּ״, אומר פרעה ליוסף.</p>
<p><b>חישוב:</b> בגימטריה רגילה אגדל = ${n(38)}, אגדל ממך = ${n(138)}, צמח = ${n(138)}, מנחם = ${n(138)}. ארבעת הביטויים שייכים לאותו רמז ולכן אינם נספרים כראיות נפרדות.</p>
<p><b>רמז צדדי, לא נספר כראיה:</b> גדי איזנקוט = 200 ברגיל ו־83 בסידורי. בגימטריה קטנה, שיטה משנית, הערך הוא 38. בכתיב ״אייזנקוט״ הערכים הם 210 ברגיל, 93 בסידורי ו־39 בקטן.</p>
<p><b>פרשנות:</b> זכריה ג,ח: ״כִּי הִנְנִי מֵבִיא אֶת עַבְדִּי צֶמַח״. זכריה ב,יד עד ד,ז היא הפטרת שבת חנוכה הראשונה, ובה המנורה.</p>
<p><b>38 כשורש הצמח, מהפוסטים הקודמים בסדרה:</b></p>
<p>בפוסט <a href="/post/roman-telescope-358-291-dim5-20261208">טלסקופ רומן</a> (8.12.2026) נכתב: תאריך השיגור לפי הסרטון 30.8.2026, בלי האפס 30.8 הוא 38 ובהיפוך 83, ו־38 הוא שורש רמזי הצמח; ובימים אלה קמה בישראל הממשלה ה־38. מקור התאריך הוא סרטון ב־TikTok, ובפוסט ההוא צוין שתאריך השיגור לא אומת.</p>
<p>בפוסט ״גלרית דוד המלך 23״ (2025): ״שורש רמזי ה׳צמח=138׳ יום למחרת שריפה ענקית בכביש 38״, ובאותו מקום המסתתר 380. · בפוסט על סופת האש בארצות הברית (2025): ״38 מספרי הצמח (138)״. · בפוסט על רעידת האדמה (2024): התאריך 13.8 ״אותיות צמח = 138״. · בפוסט ״תדר הגאולה מתגבר״: ״בליל 18.3 המרמז על צמח = 138״. · בפוסט על עסקת החטופים (2022) מופיע 383 כ״שורש ספרות צמח״, מספר אחר מ־38.</p>
<p>הפוסטים: <a href="/post/%d7%92%d7%9c%d7%a8%d7%99%d7%aa-%d7%93%d7%95%d7%93-%d7%94%d7%9e%d7%9c%d7%9a-%d7%aa%d7%a9%d7%a4%d7%94-21">גלרית דוד המלך</a> · <a href="/post/%d7%a1%d7%95%d7%a4%d7%aa-%d7%90%d7%a9-%d7%91%d7%90%d7%a8%d7%94%d7%91-%d7%9b%d7%9e%d7%95-%d7%90%d7%a8%d7%9e%d7%92%d7%93%d7%95%d7%9f-%d7%a8%d7%9e%d7%96%d7%99-%d7%94%d7%9e%d7%99%d7%9c%d7%94">סופת אש</a> · <a href="/post/%d7%a8%d7%9e%d7%96%d7%99-%d7%9c%d7%91%d7%a0%d7%95%d7%9f-%d7%9e%d7%aa%d7%a2%d7%93%d7%9b%d7%9f">רמזי לבנון</a> · <a href="/post/%d7%a8%d7%9e%d7%96%d7%99%d7%9d-%d7%9e%d7%a0%d7%a4%d7%99%d7%9c%d7%aa-%d7%92%d7%9c-%d7%9e%d7%90%d7%99%d7%a8-%d7%90%d7%99%d7%96%d7%a0%d7%a7%d7%95%d7%98">תדר הגאולה</a> · <a href="/post/%d7%a8%d7%9e%d7%96%d7%99-%d7%99%d7%a8%d7%95%d7%a9%d7%9c%d7%99%d7%9d-%d7%9b%d7%91%d7%99%d7%a9-%d7%97%d7%93%d7%a9-%d7%9c%d7%99%d7%a8%d7%95%d7%a9%d7%9c%d7%99%d7%9d-%d7%9b%d7%91%d7%99%d7%a9-16-%d7%a8">עסקת החטופים</a>.</p>`,
}));

// 3. The thirty-eighth government = 642 (10.12 night).
U.push(unit({
  id: "g38-642", title: "הממשלה השלושים ושמונה והנר השביעי", syms: ["calendar-days", "layers"],
  stationHtml: station({ date: "10.12.2026 · ליל נר שביעי, א׳ בטבת", text: "ההשבעה התקיימה בלילה שבו מדליקים את הנר השביעי.", sources: [SRC.globes] }),
  heroHtml: hero([[642, "הממשלה השלושים ושמונה"]]),
  essence: `הממשלה השלושים ושמונה במילוי בלבד = ${n(642)}, כמו נר שביעי, שר האופים ובית הבחירה ברגיל: הקשר יוסף והמקדש.`,
  front: rowsBlock([row("g38-642", "הממשלה השלושים ושמונה", "מילוי בלבד", 642), row("g38-642", "נר שביעי", "רגיל", 642), row("g38-642", "שר האופים", "רגיל", 642), row("g38-642", "בית הבחירה", "רגיל", 642)]),
  depth: `<p><b>חישוב:</b> הממשלה השלושים ושמונה, ברגיל 1518, במילוי 2160, ומילוי בלבד הוא ההפרש: 2160 פחות 1518 = ${n(642)}. הנוסח במילים הוא בחירה עריכתית; הנוסח ״הממשלה ה־38״ במספר אינו אותו ביטוי.</p>
<p><b>חישובים נוספים באותו ביטוי:</b> אתבש ${n(737)}, ובו שלהבת = ${n(737)} ברגיל; מיקום האות ${n(233)}, ובו יחזקאל בן בוזי = עץ החיים = אור יהוה = ${n(233)} ברגיל.</p>
<p><b>פרשנות:</b> שר האופים הוא האיש שיוסף פתר את חלומו; בית הבחירה הוא המקדש. הקשר בין נר שביעי, יוסף והמקדש הוא קריאה של בעל האתר.</p>
<p><b>הערה:</b> אות רבתי דורשת אות מסומנת, ולכן לא נחשבה כאן.</p>`,
}));

// 3b. The date of the swearing-in, 10.12 -> 112 (a separate station in the first draft).
U.push(unit({
  id: "g38-date-112", title: "יום ההשבעה: 10.12 ו־112", syms: ["clock", "arrow-left-right"],
  stationHtml: station({ date: "10.12.2026", text: "יום ההשבעה, לפי התאריך שבו התקיימה הצבעת האמון.", sources: [SRC.ynet, SRC.toi] }),
  heroHtml: hero([[112, "10.12 בלי האפס הפנימי"]]),
  essence: `התאריך 10.12 נקרא ${n(1012)}, ובהשמטת האפס הפנימי ${n(112)}: משיח באתבש = יהוה אלהים = יבק ברגיל. המספר של יום האירוע עצמו.`,
  caution: "קריאת תאריך כמספר והשמטת האפס הפנימי הן הצעת קריאה של בעל האתר. תאריך אינו שיטת גימטריה, ואין כלל קבוע לכך.",
  front: rowsBlock([row("g38-date-112", "משיח", "אתבש", 112), row("g38-date-112", "יהוה אלהים", "רגיל", 112)]),
  depth: `<p><b>חישוב:</b> משיח באתבש = ${n(112)}. יהוה אלהים = ${n(112)} ברגיל, וגם יבק = ${n(112)} ברגיל.</p>
<p><b>הבחנה:</b> בשונה מהאפס הסופי, שיש לו כלל מוגדר, השמטת אפס פנימי בתאריך היא הצעה. כלל השעון לא הוחל על תאריך.</p>`,
}));

// 4. The announcement, 6.12 "I succeeded" (a separate station in the first draft).
U.push(unit({
  id: "g38-announce-612", title: "עלה בידי: 6.12", syms: ["arrow-left-right", "clock", "book-open"],
  stationHtml: station({ date: "6.12.2026 · יום ראשון", text: "איזנקוט הודיע לנשיא הרצוג שעלה בידו להרכיב ממשלה.", sources: [SRC.calcalist, SRC.mako6, SRC.n13] }),
  heroHtml: hero([[612, "6.12 = ברית"], [216, "גבורה"]]),
  essence: `ברגע שנאמר ״עלה בידי״ מסתתר בתאריך סוד קטן: 6.12 נקרא ${n(612)} = ברית, ובסיבוב הספרות סביב ה־1 מגיע ל־${n(216)} = גבורה = יראה = ראיה. שם הממשלה במילוי = ${n(2160)}, פי עשרה.`,
  caution: "קריאת תאריך כמספר היא פרשנות. תאריך אינו שיטת גימטריה.",
  front: rowsBlock([row("g38-announce-612", "ברית", "רגיל", 612), row("g38-announce-612", "גבורה", "רגיל", 216), row("g38-announce-612", "הממשלה השלושים ושמונה", "מילוי", 2160)]),
  depth: `<p><b>עובדה:</b> ב־6.12.2026 הודיע איזנקוט לנשיא הרצוג שעלה בידו להרכיב ממשלה (כלכליסט, מאקו וחדשות 13, בקישורים שלמעלה).</p>
<p><b>חישוב:</b> גבורה = יראה = ראיה = ${n(216)} ברגיל. ברית = ${n(612)}. מילוי של שם הממשלה, 2160, חלקי 10 = 216, לפי כלל האפס הסופי. ואמרת אל פרעה כה אמר יהוה בני בכרי ישראל = ${n(2160)} ברגיל (שמות ד,כב).</p>
<p><b>מקורות לרעיון:</b> רבנו בחיי, שמות יד,כא: ״שהן למדת הגבורה הן הולכות למפרע ולצד שמאל״. הפסוק ״וברית שלומי לא תמוט״ (ישעיהו נד,י). זכריה ו,יב, שבו הספרות 6:12, מופיע ביחידה על היכל יהוה.</p>
<p><b>פרשנות:</b> קריאת 6.12 כ־612 והיפוכו 216 היא הצעת קריאה. גם היחידה הזאת הופיעה לראשונה בפוסט <a href="/post/sharshar-elections-redemption-hints-draft">הבחירות לכנסת ה־26</a>.</p>`,
}));

// 5. 17.11 Knesset Speaker election, 66 votes, Kahana 566 (omitted in revision 1).
U.push(unit({
  id: "g38-speaker-66-566", title: "בחירת יושב ראש הכנסת: 66 קולות", syms: ["circle-dot", "book-open", "waves"],
  stationHtml: station({ date: "17.11.2026 · יום שלישי", text: "הכנסת ה־26 בחרה את מתן כהנא ליושב ראש הכנסת, 66 קולות מול 52 שניתנו לאופיר כץ.", sources: [SRC.kn17, SRC.kn19, SRC.ih, SRC.kikar] }),
  heroHtml: hero([[66, "קולות"], [566, "מתן כהנא"]]),
  essence: `מספר הקולות, ${n(66)}, הוא בן דוד = והיו אחד בידי, מנבואת איחוד העצים (יחזקאל ל״ז, יט). והיושב ראש שנבחר, מתן כהנא = משיח בן יוסף = ${n(566)}: איחוד בני יוסף ובני דוד, שלושה שבועות לפני ההשבעה.`,
  caution: "גילוי השם מתן כהנא = משיח בן יוסף הוא של יצחק שחר קנדרו. מספר הקולות והיריבים לפי הודעת הכנסת והעיתונות.",
  front: rowsBlock([row("g38-speaker-66-566", "מתן כהנא", "רגיל", 566), row("g38-speaker-66-566", "משיח בן יוסף", "רגיל", 566), row("g38-speaker-66-566", "בן דוד", "רגיל", 66), row("g38-speaker-66-566", "והיו אחד בידי", "רגיל", 66)]),
  depth: `<p><b>עובדה:</b> ב־17.11.2026, שבוע אחרי השבעת הכנסת ב־10.11, נבחר מתן כהנא ליושב ראש הכנסת ה־26. לפי הדיווחים, נתמך על ידי כל מפלגות גוש השינוי, כולל הרשימה המשותפת ורע״ם; המפלגות החרדיות תמכו במועמד הליכוד, אופיר כץ.</p>
<p><b>חישוב:</b> מתן כהנא = משיח בן יוסף = ${n(566)} ברגיל. בן דוד = והיו אחד בידי = ${n(66)} ברגיל (יחזקאל ל״ז, יט). יושב ראש הכנסת ברגיל הוא ${n(1354)}, ולא נקשר כאן לרמז.</p>
<p><b>קרדיט:</b> מתן כהנא = משיח בן יוסף: יצחק שחר קנדרו.</p>
<p><b>פרשנות:</b> חיבור 66 הקולות לאיחוד העצים, ומתן כהנא לבני יוסף, הוא קריאה של בעל האתר. אין בו קביעה על תפקידו של כהנא בממשלה, ולא נקבע כאן כלום על הממשלה החדשה.</p>
<p><b>המשך:</b> המספר 66 מופיע גם בגילו של איזנקוט, ביחידה על גיל 66.</p>`,
}));

// 6. Background station: age 66.
U.push(unit({
  id: "g38-joseph-david-66-156", title: "איחוד עץ יוסף ועץ דוד: גיל 66", syms: ["circle-dot", "book-open", "waves"],
  stationHtml: station({ date: "ברקע · גיל", text: "איזנקוט נולד ב־19.5.1960, ולכן ביום ההשבעה הוא בן 66.", sources: [SRC.mfa], background: true }),
  heroHtml: hero([[66, "גילו ביום ההשבעה"], [156, "והיו לאחדים בידך"]]),
  essence: `איזנקוט בן ${n(66)}, ושמו = חג האורים = ${n(66)} בסידורי: הכל בחג האורים. מנבואת איחוד העצים, והיו לאחדים בידך = יוסף = ציון = ${n(156)} (יחזקאל ל״ז, יז). ובחנוכה קוראים בתורה באפרים ביום השביעי ובמנשה בשמיני, בני יוסף.`,
  front: rowsBlock([row("g38-joseph-david-66-156", "איזנקוט", "סידורי", 66), row("g38-joseph-david-66-156", "חג האורים", "סידורי", 66), row("g38-joseph-david-66-156", "והיו לאחדים בידך", "רגיל", 156), row("g38-joseph-david-66-156", "יוסף", "רגיל", 156)]),
  depth: `<p><b>עובדה:</b> איזנקוט נולד ב־19.5.1960 בטבריה (לפי הביוגרפיות הציבוריות, ובהן פרופיל משרד החוץ). קריאות התורה בחנוכה: יום שביעי במדבר ז,מח עד נג (נשיא אפרים), יום שמיני במדבר ז,נד עד ח,ד (נשיא מנשה).</p>
<p><b>חישוב:</b> איזנקוט = ${n(66)} סידורי, חג האורים = ${n(66)} סידורי, והיו לאחדים בידך = יוסף = ציון = ${n(156)} רגיל (יחזקאל ל״ז, יז). בן דוד = והיו אחד בידי = ${n(66)} ברגיל מוצגים ביחידה על בחירת יושב ראש הכנסת.</p>
<p><b>חישוב על נוסח שנוי:</b> גדעון איזנקוט = עץ יוסף = ${n(316)} רגיל. השם ״גדעון״ לא אושר כשמו הרשמי, ולכן זה חישוב על נוסח בלבד. גדי איזנקוט הוא 200 ברגיל, לא 316.</p>
<p><b>פרשנות:</b> יחזקאל ל״ז מתאר איחוד עץ יוסף ועץ דוד. החיבור בין איחוד העצים לממשלה שהוקמה, ובין הקריאה בבני יוסף בימי הנרות האחרונים, הוא קריאה של בעל האתר.</p>`,
}));

// 7. Background station: service 41, chief of staff 21.
U.push(unit({
  id: "g38-david-14-41", title: "דוד וסוד ההיפוך: 14 ו־41", syms: ["arrow-left-right", "book-open", "clock"],
  stationHtml: station({ date: "ברקע · שירות", text: "איזנקוט התגייס לגולני ב־1978 וסיים בינואר 2019 את תפקידו כרמטכ״ל ה־21, אחרי 41 שנות שירות.", sources: [SRC.idf], background: true }),
  heroHtml: hero([[41, "שנות שירות"], [14, "דוד"], [21, "רמטכ״ל"]]),
  essence: `מהרמטכ״ל ה־${n(21)} לראשות הממשלה, אחרי ${n(41)} שנות שירות. דוד = ${n(14)} ברגיל ו־${n(41)} במשולש, והיפוך הספרות 14 ו־41 עומד מול הפסוק על מינוי יוסף: ״ראה נתתי אתך על כל ארץ מצרים״, בראשית מא,מא.`,
  front: rowsBlock([row("g38-david-14-41", "דוד", "רגיל", 14), row("g38-david-14-41", "דוד", "קדמי", 41)]),
  depth: `<p><b>עובדה:</b> לפי אתר צה״ל, איזנקוט התגייס ב־1978, היה הרמטכ״ל ה־21 בין 2015 ל־2019, וסיים את שירותו בינואר 2019 אחרי 41 שנים.</p>
<p><b>חישוב:</b> דוד = ${n(14)} ברגיל, ובשיטת המשולש (הקדמי) = ${n(41)}. היפוך הספרות 14 ל־41 נפרד משיטות הגימטריה. כתובת הפסוק, מ״א ו־מ״א, אינה גימטריה.</p>
<p><b>פרשנות:</b> ״וַיֹּאמֶר פַּרְעֹה אֶל יוֹסֵף רְאֵה נָתַתִּי אֹתְךָ עַל כָּל אֶרֶץ מִצְרָיִם״. הכתוב מינה את יוסף, ובאקטואליה איזנקוט מקבל את השלטון. גילוי מרכזי של בעל האתר.</p>
<p><b>לשון המקרא בסביבה:</b> מא,לח ״רוח אלהים בו״; מא,מב ״בגדי שש״ כולל את האותיות גדי, אך אינו שם עצמאי.</p>
<p><b>21 במקומות נוספים:</b> 21 הם גם מספר המנדטים של מפלגת ישר, ו־21 הנרות בששת הלילות הראשונים של חנוכה.</p>`,
}));

// 8. Tzemach, Menachem, Chanukah.
U.push(unit({
  id: "g38-tzemach-menachem-chanukah", title: "צמח, מנחם וחנוכה", syms: ["sprout", "calendar-days", "arrow-left-right"],
  stationHtml: station({ date: "10.12 עד 12.12.2026", text: "ההשבעה נערכה בימי חנוכה, בשבוע שבו עוברים מהנר השביעי לזאת חנוכה.", sources: [SRC.hebcal] }),
  heroHtml: hero([[138, "צמח = מנחם"], [89, "חנוכה"]]),
  essence: `צמח ומנחם, שמות של המשיח, שווים ${n(138)} ברגיל, ומנחם באתבש = ${n(89)} = חנוכה ברגיל. ההשבעה נערכה בלילה של החג הזה.`,
  front: rowsBlock([row("g38-tzemach-menachem-chanukah", "צמח", "רגיל", 138), row("g38-tzemach-menachem-chanukah", "מנחם", "רגיל", 138), row("g38-tzemach-menachem-chanukah", "מנחם", "אתבש", 89), row("g38-tzemach-menachem-chanukah", "חנוכה", "רגיל", 89)]),
  depth: `<p><b>עובדה במסורת:</b> בירושלמי ברכות ב,ד: ״הוא צמח הוא מנחם״ (הנוסח לא נבדק מול כתב היד).</p>
<p><b>חישוב:</b> צמח באתבש = ${n(75)}, ולא 89. רק מנחם באתבש הוא ${n(89)}.</p>
<p><b>פרשנות:</b> זכריה ד,ו: ״לֹא בְחַיִל וְלֹא בְכֹחַ כִּי אִם בְּרוּחִי״, מהפטרת חנוכה ובה המנורה. ובחנוכה: מעטים מול רבים.</p>`,
}));

// 9. The secret of opposites 776/878.
U.push(unit({
  id: "g38-opposites-776-878", title: "סוד ההפכים", syms: ["contrast", "waves"],
  stationHtml: station({ date: "10.12.2026", text: "השלטון עבר בהצבעה מגוש אחד לאחר, בלילה שבו ״מה שנראה הפוך״ הפך לממשלה.", sources: [SRC.aljaz, SRC.toi] }),
  heroHtml: hero([[776, "ביאת המשיח"], [878, "עולם הפוך ראיתי"]]),
  essence: `בפוסט של יניב לוי על הבחירות הימין נגד השמאל = ${n(776)} במסתתר = ביאת המשיח ברגיל; ועולם הפוך ראיתי = ${n(878)} = משיח במילוי.`,
  caution: "הקריאה רעיונית ואינה מזהה גוש עם אור או חושך.",
  front: rowsBlock([row("g38-opposites-776-878", "הימין נגד השמאל", "מסתתר", 776), row("g38-opposites-776-878", "ביאת המשיח", "רגיל", 776), row("g38-opposites-776-878", "עולם הפוך ראיתי", "רגיל", 878), row("g38-opposites-776-878", "משיח", "מילוי", 878)]),
  depth: `<p><b>חישוב:</b> ביאת המשיח = שלמות = נקודה אמצעית = צירוף מקרים = ${n(776)} ברגיל. חשך ואור = יעקב ועשו = ${n(776)} במסתתר. עולם הפוך ראיתי = דבר מתוך דבר = ${n(878)} ברגיל.</p>
<p><b>קרדיט:</b> הימין נגד השמאל = 776 במסתתר: יניב לוי, בפוסט <a href="/post/sharshar-elections-redemption-hints-draft">הבחירות לכנסת ה־26</a>.</p>`,
}));

// 10. Build the temple, 555 (Zechariah 6:12).
U.push(unit({
  id: "g38-heichal-555", title: "ובנה את היכל יהוה", syms: ["book-open", "waves"],
  stationHtml: station({ date: "10.12.2026 · חמישי", text: "יום ההשבעה בנבואת הצמח: זכריה ו,יב ״הנה איש צמח שמו ומתחתיו יצמח ובנה את היכל יהוה״.", sources: [SRC.ynet] }),
  heroHtml: hero([[555, "ובנה את היכל יהוה"]]),
  essence: `בנבואה על איש הצמח נאמר ״ובנה את היכל יהוה״ = ${n(555)} ברגיל, ומשיח בן יוסף באתבש = ${n(555)}. אותו משיח בן יוסף ברגיל, ${n(566)}, הוא מתן כהנא, יושב ראש הכנסת שנבחר ב־17.11.`,
  front: rowsBlock([row("g38-heichal-555", "ובנה את היכל יהוה", "רגיל", 555), row("g38-heichal-555", "משיח בן יוסף", "אתבש", 555)]),
  depth: `<p><b>חישוב:</b> הנה איש צמח שמו = חרבות ברזל = ${n(855)} ברגיל. יבא שילה = משיח = ${n(358)} ברגיל. שילה באתבש = צמח דוד = ${n(152)} ברגיל. חסד (72) ובן דוד (66) מסתכמים ב־${n(138)}, חשבון משלים בלבד.</p>
<p><b>קרדיט:</b> מתן כהנא = משיח בן יוסף: יצחק שחר קנדרו (ראו היחידה על בחירת יושב ראש הכנסת).</p>
<p><b>פרשנות:</b> איש צמח שבונה את ההיכל הוא קריאה של בעל האתר בהמשך לרמז הצמח של היום. המספרים 555 ו־855 מופיעים גם בפוסטים קודמים: <a href="/post/%d7%90-%d7%9c%d7%95%d7%94%d7%99%d7%9d-%d7%94%d7%a6%d7%99%d7%9c-%d7%90%d7%95%d7%aa%d7%99-%d7%9b%d7%93%d7%99-%d7%a9%d7%90%d7%97%d7%96%d7%99%d7%a8-%d7%90%d7%aa-%d7%90%d7%9e%d7%a8%d7%99%d7%a7%d7%94">רמזי נאום ההשבעה של טראמפ</a> (2025) ו<a href="/post/%d7%9e%d7%a6%d7%99%d7%9c%d7%99%d7%9d-%d7%91%d7%99%d7%97%d7%93-%d7%90%d7%aa-%d7%a2%d7%9d-%d7%99%d7%a9%d7%a8%d7%90%d7%9c-%d7%9e%d7%92%d7%96%d7%a8%d7%95%d7%aa-%d7%a7%d7%a9%d7%95%d7%aa-%d7%95%d7%a8%d7%a2">קריאת פיטום הקטורת</a> (2015).</p>`,
}));

// 11. Revelation 1237.
U.push(unit({
  id: "g38-revelation-1237", title: "התגלות והתחלת הגאולה", syms: ["scan-line", "waves", "globe"],
  stationHtml: station({ date: "10.12.2026", text: "איזנקוט הושבע לראשות הממשלה.", sources: [SRC.ynet, SRC.aljaz] }),
  heroHtml: hero([[1237, "התגלות = התחלת הגאולה"]]),
  essence: `התגלות והתחלת הגאולה = ${n(1237)} במסתתר. בנוסח ״גדעון איזנקוט ראש הממשלה״ הערך ברגיל הוא ${n(1237)}, גילוי של יצחק שחר קנדרו.`,
  caution: "השם ״גדעון״ לא אושר כשמו הרשמי של איזנקוט. החישוב נכון לנוסח הזה בלבד ואינו טענה על האיש.",
  front: rowsBlock([row("g38-revelation-1237", "התגלות", "מסתתר", 1237), row("g38-revelation-1237", "התחלת הגאולה", "מסתתר", 1237), row("g38-revelation-1237", "גדעון איזנקוט ראש הממשלה", "רגיל", 1237)]),
  depth: `<p><b>חישוב:</b> עלות השחר = אתה הוא אחרון = ${n(1237)} במסתתר. התגלות ברגיל = ${n(844)}.</p>
<p><b>קרדיט:</b> גדעון איזנקוט ראש הממשלה = 1237: יצחק שחר קנדרו.</p>
<p><b>בארכיון הרמזים:</b> המספר 1237 מופיע גם בפוסט <a href="/post/%d7%a8%d7%9e%d7%96%d7%99-%d7%94%d7%91%d7%97%d7%99%d7%a8%d7%95%d7%aa-%d7%94%d7%a8%d7%91%d7%99%d7%a2%d7%99%d7%95%d7%aa-%d7%99%d7%90-%d7%a0%d7%99%d7%a1%d7%9f-%d7%99%d7%95%d7%9d-%d7%94%d7%95%d7%9c%d7%93">רמזי הבחירות והממשלה</a> (2021), בפוסט <a href="/post/%d7%90-%d7%9c%d7%95%d7%94%d7%99%d7%9d-%d7%94%d7%a6%d7%99%d7%9c-%d7%90%d7%95%d7%aa%d7%99-%d7%9b%d7%93%d7%99-%d7%a9%d7%90%d7%97%d7%96%d7%99%d7%a8-%d7%90%d7%aa-%d7%90%d7%9e%d7%a8%d7%99%d7%a7%d7%94">רמזי נאום ההשבעה של טראמפ</a> (2025) ובפוסט <a href="/post/sharshar-elections-redemption-hints-draft">הבחירות לכנסת ה־26</a>.</p>`,
}));

// 12. Secret of time: two Chanukah Sabbaths, Miketz, 44.
U.push(unit({
  id: "g38-time-44", title: "סוד הזמן: שתי שבתות חנוכה", syms: ["clock", "calendar-days"],
  stationHtml: station({ date: "27.10 עד 12.12.2026", text: "הבחירות ב־27.10, ההשבעה ב־10.12, ושתי שבתות חנוכה: 5.12 בפרשת וישב ו־12.12 בפרשת מקץ, זאת חנוכה.", sources: [SRC.results, SRC.hebcal] }),
  heroHtml: hero([[44, "ימים מהבחירות להשבעה"]]),
  essence: `בין הבחירות ב־27.10 להשבעה ב־10.12 עברו ${n(44)} ימים. חנוכה = כסלו = ${n(44)} בסידורי, ובשמונת הלילות מדליקים 44 נרות כולל השמשים. ההשבעה נערכה בין שתי שבתות החג, בשבועיים שבהם קוראים על יוסף: מוכר בבור ועולה לשלטון.`,
  front: rowsBlock([row("g38-time-44", "חנוכה", "סידורי", 44), row("g38-time-44", "כסלו", "סידורי", 44)]),
  depth: `<p><b>עובדה:</b> 44 ימים הם הפרש תאריכים. 44 נרות: 1 עד 8 הם 36, ועוד 8 שמשים. הקריאה בפרשת השבוע: וישב ב־5.12 ומקץ ב־12.12; בחנוכה עצמה קוראים ביום השביעי באפרים וביום השמיני במנשה.</p>
<p><b>חישוב:</b> יום חמישי = משיח בן דוד = ${n(424)} ברגיל, והחישוב חוזר מדי שבוע. ישר = ${n(510)}, בינה = ${n(67)}, יהוה = ${n(26)} ברגיל. הכנסת ה־26 מספרה 26, כמו יהוה, והמספר הסידורי אינו גימטריה. חנוכה ומתן כהנא = 26 בגימטריה קטנה, רמז צדדי.</p>
<p><b>הבחנה:</b> יום עברי אינו נר. הנר השביעי נדלק בלילה שבין ל׳ בכסלו לא׳ בטבת.</p>`,
}));

const closing = `<h2>המשך המחקר</h2><p class="g38-ref"><a href="/post/sharshar-elections-redemption-hints-draft">הבחירות לכנסת ה־26</a><a href="/post/bennett-balance-14-1400-14000-20261203">בנט, 14, 1,400 ו־14,000</a><a href="/post/roman-telescope-358-291-dim5-20261208">טלסקופ רומן</a></p>`;

const caption = `<p><small>תמונת השער: אילוסטרציה של חנוכייה שנוצרה על ידי המערכת, לא צילום מהאירוע.</small></p>`;
const html = `<div dir="rtl">${css}
${caption}
${U.join("\n")}
${closing}</div>\n`;

writeFileSync(join(here, "content.html"), html);
writeFileSync(join(here, "rows.json"), JSON.stringify(rows, null, 2));
console.log(`units=${U.length} rows=${rows.length} bytes=${Buffer.byteLength(html)}`);

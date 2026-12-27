// Reads the canonical engine and the public readers (read only) and writes src/snapshot.json for the offline previews.
// Run: NODE_USE_ENV_PROXY=1 node docs/reviews/royal-calculator-research-337-20261223/lab/build-snapshot.mjs
import fs from "node:fs";
import { SUPABASE_URL, SUPABASE_ANON } from "./public-key.mjs";

const EXPRESSIONS = ["משיח","נחש","אהבה","אחד","ביאת המשיח","צירוף מקרים","דעת","גאולה","שלום","שלום עולם","התגלות","חכמה","בינה","תורה","ישראל","ירושלים","אמת","חסד","מלכות","אור","אין סוף","אור הגאולה","מלך","מלך המשיח","משיח בן דוד","סוד","יין","משה","תפילה","תשובה","צום","קול","ממון","שבת","ברכה","עץ","עץ החיים","תפארת","כתר","דוד","דוד המלך","בית המקדש","חשמל","נס","נשמה","רוח","נפש","לב","עולם","סוף","פרץ","ארץ ישראל","שלמות","תיקון עצמי","יחיד","כבוד","זהב","אדם","לויתן","פסח","נצח","עשרים"];
// Neutral control phrases for the coincidence baseline. No people of the news, no personal claims.
const CONTROL = ["יציב","שכינה","עולם המחשבה","בית חולים","תינוק","משולש","לימוד","הערפל","עבר הירדן","מיכה","ביטחון","זבולון","יחזקאל","עמוס","אופנים","עצם","חבקוק","דיבור","רובוט","צפניה","זכריה","אדם קדמון","יעקב אבינו","ראובן","ירמיהו","יצחק אבינו","כרובים","נוריאל","קיבוץ נדחים","אינטרנט","הר סיני","רחל אמנו","אהרן הכהן","לג בעומר","עולם הבריאה","רחום וחנון","הושע","רבקה אמנו","יום הכיפורים","עולם היצירה","שמעון","שלמה המלך","תהלים","אשר","קבר רחל","נפתלי","שרה אמנו","משה רבנו","זריזות","שרפים","זוהר הקדוש","ספר יצירה","תיקון עולם","בניין ירושלים","חשבון נפש","פרקי אבות","התבודדות","יששכר","חיות הקודש","שיבת ציון","מערת המכפלה","בניין בית המקדש","נפש רוח נשמה","ספירת העומר","מסירות נפש","העלאת ניצוצות","שמיני עצרת","חמשה חומשי תורה","תקיעת שופר","חלון","כיסא","מחברת","עיפרון","ספסל","גשר","נהר","ענן","מטריה","לחם","חמאה","דבורה","פרפר","גינה","סולם","מפתח","מנורה","שעון","רכבת","כביש","מגדל","ארנק","מטבח","כפית","צלחת","שולחן","וילון","מראה","סבון","מגבת","כרית"];
const REFUSED = /אובמה|אובאמה|עמלק|חמאס|נסראללה|לילית|אשפה|רקבון|מת\b|זיבה|טמאה|אירן|חמינאי|ארהב|אטומי|רפח|חורבן|יקוםשיח|שבוים|קונספירציה|מי משיח|מי המשיח|היום$|משיחך|כולכם|ליברפול|טיל|ריסוק|עברת|יהוה|ליצן|מגנומיטר/;
// The preview shows study material only; news and people of the news stay on the site.
const NEWS = /טראמפ|ביידן|פוטין|מלחמ|פצוע|חטופ|חיסול|סינוואר|סינואר|דריסת|מתה|טיסה|מכות|אמירויות|מלכת אנגליה|צ'ארלס|צרעות|פרסם|בולענים|נתניהו|ביבי|פיגוע|טבח|נרצח|הרוג|קורונה|עזה|לבנון|איראן|אוקראינה|רוסיה|כנסת|בחירות|שליט|אסון|רעידת|בנט|לפיד|חמינאי|ליברפול|עוטף/;
const MIRROR_GAPS = ["איק בכר","אטבח","מיקום האות","מילוי גדול"];

// The first words a reader sees were chosen by hand from the same verified, published rows. A pick that is not in those rows is dropped.
const PICK = {
  13: "אחד,אהבה,דאגה,אגדה", 14: "דוד,יד,זהב,חבד,אוהב", 32: "לב,יחיד,כבוד,זיווג", 45: "אדם,גאולה,מה,לב אחד", 67: "בינה,אלול,יבנה,טובים",
  70: "סוד,יין,סובב,הבחנה", 72: "חסד,גלגול,ללבי,יוון", 73: "חכמה,החיים,אני הוא,מחכה", 90: "מלך,מים,לימוד,יעוד,יודע", 109: "דוד המלך,מנוחה,נגון,מדינה",
  110: "נס,עם,קוד,דמיון,ימין", 136: "קול,סולם,צום,ממון,עיון", 146: "עולם,סוף,סיוע,מציאה", 148: "נצח,פסח,יצמח,מאזנים", 160: "עץ,כסף,סימן,צלם,סלע",
  207: "אור,אין סוף,רז,אדון עולם", 214: "רוח,ניצחון,עם סגולה,ארובה", 227: "ברכה,זכר,ארוך", 233: "עץ החיים,זכור,רגל,בכורה", 257: "אור הגאולה,ארון,נורא,נזר,אורים",
  345: "משה,אל שדי,שילה,רקמה", 358: "משיח,נחש,השם אחד,יבא שילה,רמז פלא,אור העולם,שם חי", 370: "במהרה בימינו,פרץ,שלם,שכן,רצף", 376: "שלום,עשו,מדבר סיני,קול רם,צפור",
  378: "חשמל,שבוע,מלבוש,עליה לרגל", 395: "נשמה,השמים,פרנסה,משנה,משימה", 424: "משיח בן דוד,האחדות,חיות,מעבר יבק", 430: "נפש,שקל,מספרים,תהו ובהו", 441: "אמת,והיא שעמדה,גחלת,כן יהי רצון",
  453: "מלך המשיח,ביאת גואל,תחילה,סוד החשמל", 474: "דעת,חכמות,פלא המשיח,עץ השדה", 496: "מלכות,לויתן,תמלוך,צרור", 522: "עלה זית,דבר חשוב,חותם חיים", 525: "תפילה,זרע אברהם,פתילה",
  541: "ישראל,חשך ואור,עבר הירדן", 596: "ירושלים,פנימיות,שומרים,פירוש", 611: "תורה,גמילות חסדים,רצוא ושוב,אמצעית", 620: "כתר,עשרים,צפנת,חכמה בינה ודעת,נשמה טהורה", 702: "שבת,דבר מלכות,מסתבר",
  713: "תשובה", 776: "ביאת המשיח,צירוף מקרים,שלמות,הכל מתחבר כאן,נקודה אמצעית,תיקון עצמי", 832: "ארץ ישראל,דעת משיח,שירה חדשה", 844: "התגלות,תוחלת,בי נשבעתי", 861: "בית המקדש,ראש השנה,לך תשוקה", 1081: "תפארת,תורת הסוד,מעלת ישראל",
};
const pickOf = (n, usable) => String(PICK[n] || "").split(",").filter((p) => usable.some((w) => w.phrase === p));

const headers = { apikey: SUPABASE_ANON, authorization: `Bearer ${SUPABASE_ANON}`, "content-type": "application/json" };
const rpc = async (name, body) => { const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, { method: "POST", headers, body: JSON.stringify(body) }); if (!r.ok) throw new Error(`${name} ${r.status} ${(await r.text()).slice(0, 160)}`); return r.json(); };
const get = async (path) => { const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers }); if (!r.ok) throw new Error(`${path} ${r.status} ${(await r.text()).slice(0, 160)}`); return r.json(); };
const pool = async (items, size, fn) => { const out = []; let i = 0; await Promise.all(Array.from({ length: size }, async () => { while (i < items.length) { const at = i++; out[at] = await fn(items[at]); } })); return out; };
const decode = (t) => String(t || "").replace(/&#8211;/g, "–").replace(/&#8230;/g, "…").replace(/&quot;/g, "״").replace(/&amp;/g, "&").replace(/&#8217;|&#039;/g, "׳").replace(/\s+/g, " ").trim();

const short = (t) => { const head = t.split("|")[0].trim(); const x = head.length > 12 ? head : t; return x.length > 96 ? `${x.slice(0, 94).replace(/\s+\S*$/, "")}…` : x; };

const registry = (await get("v_method_states?select=method_key,display_label,category,sort_order,active,scannable,execution_kind,derived_from&active=eq.true&order=sort_order"))
  .map((m) => ({ key: m.method_key, label: m.display_label, category: m.category, order: m.sort_order, scannable: m.scannable, derivedFrom: m.derived_from }));
const profiles = {};
await pool(EXPRESSIONS, 6, async (e) => { const rows = await rpc("fn_method_profile", { p_phrase: e, p_depth: "value" }); profiles[e] = Object.fromEntries(rows.filter((r) => r.computed_value != null).map((r) => [r.method_key, Number(r.computed_value)])); });
const traces = {};
await pool(EXPRESSIONS.flatMap((e) => MIRROR_GAPS.map((k) => [e, k])), 8, async ([e, k]) => {
  const t = await rpc("gematria_method_trace", { p_method_key: k, p_phrase: e });
  if (t?.verification?.parity !== true) return;
  (traces[e] ||= {})[k] = t.steps.filter((s) => /[א-ת]/.test(s.token || "")).map((s) => [s.token, s.transformed_token || null, Number(s.contribution)]);
});
const numbers = [...new Set(EXPRESSIONS.map((e) => profiles[e]["רגיל"]))];
const relations = {};
await pool(numbers, 5, async (n) => {
  const [words, posts, topics, verses, neighbors] = await Promise.all([
    get(`gematria_words?select=phrase,lead_rank,category&ragil=eq.${n}&is_verified=is.true&is_published=is.true&order=lead_rank.asc.nullslast&limit=400`),
    rpc("posts_by_number_strict", { num: n, lim: 24 }),
    get(`topic_cards_public?select=title,slug,meter_score&or=(highlight_numbers.cs.{${n}},numbers.cs.{${n}})&order=meter_score.desc.nullslast&limit=4`),
    rpc("fn_verses_by_gematria", { p_value: n, p_limit: 3 }),
    rpc("number_neighbors", { p_value: n, p_limit: 6 }),
  ]);
  const usable = words.filter((w) => !REFUSED.test(w.phrase) && !/[^א-ת ]/.test(w.phrase));
  relations[n] = {
    total: words.length,
    words: pickOf(n, usable),
    posts: posts.filter((p) => !REFUSED.test(p.title) && !NEWS.test(p.title)).slice(0, 3).map((p) => ({ title: short(decode(p.title)), slug: p.slug, wp_id: p.wp_id, date: String(p.date).slice(0, 10) })),
    topics: topics.map((t) => ({ title: decode(t.title), slug: t.slug })),
    verses: (verses?.verses || []).map((v) => ({ ref: v.ref, text: v.text })),
    neighbors: (neighbors || []).map((x) => x.value),
  };
});
const out = { takenAt: new Date().toISOString(), source: "fn_method_profile · gematria_method_trace · gematria_words (verified, published) · posts_by_number_strict · topic_cards_public · fn_verses_by_gematria · number_neighbors", registry, expressions: EXPRESSIONS, profiles, traces, relations, control: CONTROL };
fs.writeFileSync(new URL("./src/snapshot.json", import.meta.url), JSON.stringify(out));
console.log("snapshot", Object.keys(profiles).length, "expressions", registry.length, "methods", numbers.length, "numbers", JSON.stringify(out).length, "bytes");

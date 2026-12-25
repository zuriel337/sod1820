// 337 · מקרה הקבלה הראשון של פרסום תובנה, לפריוויו בלבד. שום דבר כאן אינו נכתב למסד ואינו נשלח: ההדגמה נשמרת בדפדפן של מי שבודק, ונמחקת בלחיצה.
// המילים מובאות אות באות כפי שנמסרו (25.12.2026), מתוך מקרה חתום. ההצעות של השכבה הנפרדת הן רשומות, פסוקים ותיעודים שקיימים ונבדקו, וכל אחת אומרת למה היא כאן.
import { SYSTEM_BYLINE } from "../publicIdentity.js";
import { buildTreasuryDocs2029 } from "./realityTreasury2029.js";
import { TICKER_DEFAULT_HOURS_2029, insightRow2029, insightTickerRow2029, insightWording2029, onTicker2029 } from "./insight2029.js";
import { keepTreasuryRecord2029 } from "./treasuryRecord2029.js";

const KEY = "sod29-insight-demo-v2"; // גרסה 2: אישור הנוסח נשמר בפני עצמו
export const INSIGHT_DEMO_ID_2029 = "33700683-0386-4501-8182-000000000001";
/** הבית הקיים של עדכונים בלי גלריה משלהם. */
const GALLERY = Object.freeze({ id: "52dd781c-f1ca-486a-9167-9b1b9e2d7713", name: "עדכוני גלריה", wp_gallery_id: 10001 });

const NO_CASE = Object.freeze({ original: "", edits: [], event: null, layer: [], gaps: [], before: null });
let held = NO_CASE;
/** מקרה הקבלה כפי שנפתח בדפדפן הזה: המילים אות באות, תיקונים קלים להצעה, תאריך עם מקור, והשכבה הנפרדת של רזיאל. בלי הקישור שנמסר הוא ריק. */
export const insightCase2029 = () => held;
export const setInsightCase2029 = (next) => { held = next ? { ...NO_CASE, ...next } : NO_CASE; };
/** פתיחת המקרה החתום: המפתח מגיע בקישור (‎#key=‎), נשמר בדפדפן הזה בלבד ויורד מיד מהכתובת. */
let opening = null;
export const openInsightCase2029 = () => (opening ??= (async () => {
  try {
    const given = /[#&]key=([\w-]{43})(?=&|$)/.exec(location.hash)?.[1];
    if (given) { localStorage.setItem(`${KEY}-key`, given); history.replaceState(history.state, "", `${location.pathname}${location.search}${location.hash.replace(/[#&]key=[\w-]{43}/, "").replace(/^&/, "#")}`); }
    const kept = given || localStorage.getItem(`${KEY}-key`);
    if (!kept) return;
    const bytes = (text) => Uint8Array.from(atob(text), (letter) => letter.charCodeAt(0)), [iv, box] = (await import("./insightCaseSealed2029.js")).default.split(".").map(bytes);
    const key = await crypto.subtle.importKey("raw", bytes(kept.replace(/-/g, "+").replace(/_/g, "/")), "AES-GCM", false, ["decrypt"]);
    setInsightCase2029(JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, box))));
  } catch { /* מפתח שגוי או דפדפן בלי אחסון: המסך נפתח ריק, לכתיבה */ }
})());

const empty = () => ({ original: held.original, accepted: [], kept: [], approved: null, event: null, discovered: null, layer: [], hours: TICKER_DEFAULT_HOURS_2029, headline: null, from: null, publishedAt: null });
const listeners = new Set();
export function readInsightDemo2029() {
  try { const kept = JSON.parse(localStorage.getItem(KEY) || "null"); return kept?.original ? { ...empty(), ...kept } : empty(); } catch { return empty(); }
}
export function keepInsightDemo2029(patch) {
  const next = patch ? { ...readInsightDemo2029(), ...patch } : empty();
  try { if (patch) localStorage.setItem(KEY, JSON.stringify(next)); else localStorage.removeItem(KEY); } catch { /* הדגמה בלי שמירה: ממשיכים בזיכרון של הדף */ }
  listeners.forEach((tell) => tell(next));
  return next;
}
export const watchInsightDemo2029 = (tell) => { listeners.add(tell); return () => listeners.delete(tell); };

/** ההדגמה כתיעוד רגיל של הזרם, דרך אותו בונה של כל התיעודים. null כל עוד לא אושרה. */
export function insightDemoDoc2029(draft = readInsightDemo2029()) {
  const id = draft.from?.id || INSIGHT_DEMO_ID_2029, { text } = insightWording2029(draft.original, held.edits, draft.accepted);
  if (!draft.publishedAt || draft.approved !== text) return null; // נוסח שלא אושר, או שהשתנה אחרי האישור, אינו מופיע בשום מקום
  const row = insightRow2029({ id, text, event: draft.event, discovered: draft.discovered, publishedAt: draft.publishedAt, gallery: GALLERY });
  const [doc] = buildTreasuryDocs2029({ gals: [GALLERY], imgs: [row] });
  if (!doc) return null;
  keepTreasuryRecord2029(id, { credit: draft.from?.credit || SYSTEM_BYLINE, source_name: draft.from?.source || "דבר המערכת" });
  return { ...doc, demo: true, headline: draft.headline || null, layer: held.layer.filter((one) => draft.layer.includes(one.id)) };
}
/** שורות הטיקר בזמן נתון: כל עוד החלון פתוח, התובנה ראשונה. אחריו היא אינה בטיקר, ונשארת בכל שאר המקומות. */
export function insightDemoTicker2029(draft, now = Date.now()) {
  const { text } = insightWording2029(draft.original, held.edits, draft.accepted);
  if (!onTicker2029(draft, now) || !draft.headline || draft.approved !== text) return [];
  return [insightTickerRow2029({ id: draft.from?.id || INSIGHT_DEMO_ID_2029, text, headline: draft.headline, publishedAt: draft.publishedAt })];
}
/** ההדגמה עומדת בזרם לפי מועד הפרסום שלה, כמו כל תיעוד. */
export const withInsightDemo2029 = (docs) => { const demo = insightDemoDoc2029(); return demo && docs ? [demo, ...docs.filter((doc) => doc.id !== demo.id)].sort((a, b) => (Date.parse(b.arrived) || 0) - (Date.parse(a.arrived) || 0)) : docs; };

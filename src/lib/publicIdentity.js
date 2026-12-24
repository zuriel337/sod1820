// 🔒 מפענח־זהות קנוני יחיד (single source of truth) לכל תצוגת־כותב ציבורית באתר.
//
// עיקרון־על (חוק צוריאל, `identity_architecture_law` + החלטות מיפוי-הזהות):
//   מקור־חומר ≠ מי שעיבד ≠ author ציבורי.
//   • זהות פרטית (שם הבעלים) / מותג־מערכת (SOD1820) / provenance של AI/מנוע/זהב
//     → כולם byline ציבורי אחד ויחיד: «מערכת כי לה׳ המלוכה».
//   • שם־חוקר/כתב אמיתי (יניב לוי, ציון סיבוני, כריסטינה…) נשמר כ-sourceCredit —
//     בלי להפוך אותו ל-author הראשי כשהתוצר עצמו הוא של המערכת.
//
// ⚠️ חוק־ברזל: ה-resolver **אינו** משנה provenance פנימי (origin/created_by/source
//    נשמרים בנתונים כפי שהם) — הוא ממפה **רק את מה שנראה למשתמש**.
//
// חתימה עשירה (rich context) כדי שהסתעפות עתידית לפי עדשה/סוג-תוכן לא תיחסם:
//   publicIdentity({ internalIdentity, provenance, contentType, sourceResearcher, lens })
//   → { author, sourceCredit }
// אפשר גם לקרוא עם מחרוזת גולמית בלבד: publicIdentity("צוריאל") — המסלול הנפוץ.

// ה-byline הציבורי הקנוני (עם גרש ׳, לא apostrophe ') — חייב להתאים למפתח ב-authors.js.
export const SYSTEM_BYLINE = "מערכת כי לה׳ המלוכה";

// שמות סוכנים/בוטים פנימיים (agent_identity). כ-byline לבד = «המערכת» (הם *עיבוד*, לא author).
// כריסטינה **אינה** כאן — היא אדם/חוקרת/מקור־חומר, לא סוכן.
const AGENT_NAMES = new Set([
  "רזיאל", "מטטרון", "אוריאל", "גבריאל", "סנדלפון", "התשבי", "מיכאל", "אספקלריא",
  "כריסטינה-בוט", "wa-christina",
]);

// שם הבעלים, בכל הכתיבים שנשמרו. חוק: אינו מוצג באתר הציבורי (תקן הפוסט המלכותי §6; ZURIEL 24.12.2026).
// ההתאמה היא לשם השלם בלבד, כדי לא לפגוע באדם אחר שזה שם משפחתו או חלק משמו.
// השם המלא מזוהה לפי טביעה (FNV-1a) ולא נכתב כאן: קובץ זה נשלח לדפדפן, ושם המשפחה אסור באתר (zuriel_surname_privacy_law).
const OWNER_NAMES = new Set(["צוריאל", "zuriel", "zuriel337"]);
// שתי הטביעות האחרונות: פרופיל ארכיון ישן שהבעלים אישר שהוא שלו (פנקס ההחלטות 35dc8055; השם הפרטי אינו מוצג בקהילה, 19.12.2026).
const OWNER_FULL_NAMES = new Set([1607712695, 1330561707, 936918611, 2785043127, 4252503389]);
const fingerprint = text => {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return hash;
};

// כל אלה = אותה ישות ציבורית אחת (המערכת): זהות־פרטית · מותג · provenance של AI/מנוע/זהב/אדמין.
// ההשוואה מתבצעת גם על המחרוזת כמות-שהיא וגם ב-lower-case.
const SYSTEM_ALIASES = new Set([
  "", "המערכת", "מערכת",
  "sod1820", "sod 1820", "agent:sod1820",
  "system",
  ...OWNER_NAMES,
  "ai", "בית המדרש", "בית המדרש · ai",
  "gap-fill",
  "זהב לא-מחובר", "זהב אחר",
  "admin-hunt", "מנוע התגליות", "מנוע הגילויים", "מנוע חידושי ההצלבות",
  // וריאנט עם apostrophe ישר של ה-byline עצמו → מנורמל לגרש הקנוני
  "מערכת כי לה' המלוכה", "מערכת כי לה׳ המלוכה",
]);

function isSystemIdentity(name) {
  const n = String(name == null ? "" : name).trim();
  if (!n) return true;
  if (SYSTEM_ALIASES.has(n) || SYSTEM_ALIASES.has(n.toLowerCase()) || isOwnerName(n)) return true;
  if (AGENT_NAMES.has(n)) return true;   // סוכן בודד כ-byline = המערכת
  return false;
}

// מפרק «סוכן · מקור» (למשל «רזיאל · כריסטינה»): הסוכן = עיבוד/provenance, הצד האנושי = מקור־חומר.
// מחזיר { identity, sourceCredit } — identity הוא מה שיוכרע ל-author, sourceCredit נשמר בנפרד.
function splitAgentSource(raw) {
  if (!raw.includes("·")) return { identity: raw, sourceCredit: null };
  const parts = raw.split("·").map(s => s.trim()).filter(Boolean);
  const agentSide = parts.find(p => AGENT_NAMES.has(p));
  const humanSide = parts.find(p => !AGENT_NAMES.has(p) && !isSystemIdentity(p));
  if (agentSide && humanSide) {
    // «רזיאל · כריסטינה» → identity=«רזיאל» (→ המערכת), sourceCredit=«כריסטינה»
    return { identity: agentSide, sourceCredit: humanSide };
  }
  return { identity: raw, sourceCredit: null };
}

/**
 * ה-resolver הקנוני. מקבל מחרוזת גולמית או אובייקט-הקשר עשיר.
 * @returns {{ author: string, sourceCredit: string|null }}
 */
export function publicIdentity(input) {
  const ctx = (input && typeof input === "object") ? input : { internalIdentity: input };
  const raw = String(ctx.internalIdentity == null ? "" : ctx.internalIdentity).trim();

  // מקור־חומר מפורש מגובר על ניחוש מהמחרוזת.
  let sourceCredit = ctx.sourceResearcher ? String(ctx.sourceResearcher).trim() : null;

  const split = splitAgentSource(raw);
  const identity = split.identity;
  if (!sourceCredit && split.sourceCredit) sourceCredit = split.sourceCredit;

  // זהות־מערכת/פרטית/provenance/מנוע/זהב/סוכן → byline ציבורי אחיד.
  if (isSystemIdentity(identity)) {
    return { author: SYSTEM_BYLINE, sourceCredit: sourceCredit || null };
  }
  // כתב/חוקר אמיתי → נשאר author ציבורי לגיטימי.
  return { author: publicSpeakerName(identity), sourceCredit: sourceCredit || null };
}

// נוחות: מחזיר רק את מחרוזת ה-author (רוב אתרי-הקריאה צריכים רק את הטקסט).
export function publicAuthorName(input) {
  return publicIdentity(input).author;
}

// ── שם הבעלים בתצוגה הציבורית (ZURIEL 24.12.2026) ─────────────────────────────────────────────
// כל קורא ציבורי שמחזיר שם להצגה עובר באחת משלוש הפונקציות. הן משנות רק את מה שנראה:
// הנתון השמור, הבעלות הפנימית ושמות החוקרים האחרים נשארים כפי שהם.
const HIDDEN_MARKS = /[\u0591-\u05c7\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g;
const ownerKey = value => String(value == null ? "" : value).normalize("NFC").replace(HIDDEN_MARKS, "")
  .replace(/\s+/g, " ").trim().replace(/^[@"'״׳]+|["'״׳]+$/g, "").toLowerCase();
export function isOwnerName(name) {
  const key = ownerKey(name);
  return OWNER_NAMES.has(key) || OWNER_FULL_NAMES.has(fingerprint(key));
}
/** שורת קרדיט: שם הבעלים אינו מופיע, וממצא שלו נשאר ממצא המערכת בלי שם. ברשימת שמות נשארים האחרים. */
export function publicCreditName(name) {
  const raw = String(name == null ? "" : name).trim();
  if (isOwnerName(raw)) return "";
  const parts = raw.split(/\s*[·|/,+&]\s*/);
  return parts.length > 1 && parts.some(isOwnerName) ? parts.filter(part => part && !isOwnerName(part)).join(" · ") : raw;
}
/** מקום שחייב שם מוצג (כותב הודעה, כרטיס אדם): הבעלים מוצג בשם המערכת. */
export function publicSpeakerName(name) {
  const raw = String(name == null ? "" : name).trim();
  return raw ? publicCreditName(raw) || SYSTEM_BYLINE : raw;
}
/** הקרדיט השמור של פוסט (כותב וכותבים נוספים) כפי שמותר להציג אותו. */
export function publicPostCredit(post) {
  const authors = post?.authors;
  return { author: isOwnerName(post?.author) ? null : post?.author ?? null,
    authors: Array.isArray(authors) ? authors.filter(name => !isOwnerName(name)) : isOwnerName(authors) ? null : authors ?? null };
}
/** תווית שהמערכת כתבה (״מחקר בהכוונת…״), לא דברי אדם: הבעלים מוחלף ב״המערכת״. שם מלא של אדם אחר אינו משתנה. */
export function publicLabelText(label) {
  const raw = String(label == null ? "" : label);
  return raw.replace(/(?<![\p{L}\p{M}_"״'׳])([ולמבכש]{0,3})(צוריאל|zuriel)(?: (\p{L}+))?(?![\p{L}\p{M}_"״'׳])/giu, (match, prefix, name, next, at) => {
    if (/(?:הרב|משה|ר['׳])\s$/.test(raw.slice(0, at))) return match;
    const rest = next && !isOwnerName(`${name} ${next}`) ? ` ${next}` : "";
    return `${prefix}${/[לבכ]$/.test(prefix) ? "" : "ה"}מערכת${rest}`;
  });
}

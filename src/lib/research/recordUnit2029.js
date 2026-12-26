// 337 · יחידת תוכן אחת: תיעוד או תובנה, והמקומות באתר שהיא מחוברת אליהם. זהות אחת וכתובת אחת; כאן רק הדלתות.
// כל שורה אומרת מה החיבור, ואם אין חיבור רשום היא אומרת את זה. אין כאן מאגר, העתקה או קשר שהמערכת ניחשה.
import { arrowsInOrder2029 } from "./treasuryRecord2029.js";
import { publicMediaTitle } from "../presentation/contentTitle.js";
import { publicPostHref } from "../publicPostUrls.js";
import { publicPostOnlyFilter } from "./publicPostBoundary.js";
import { momentCenter2029, momentWhen2029 } from "./realityMoments2029.js";

const fileOf = (url) => {
  const path = String(url || "").split(/[?#]/u)[0], old = path.match(/(\d{4}\/\d{2}\/[^/]+)\.\w{3,4}$/u), name = (old ? old[1] : path.split("/").pop().replace(/\.\w{3,4}$/u, "")).replace(/-\d{2,4}x\d{2,4}$/u, "");
  // רק שם קובץ שמזהה תמונה אחת. "image1" או שם עם תווים שהחיפוש מפרש אינם מספיקים
  return /^[\w./-]+$/u.test(name) && name.length >= (old ? 12 : 16) ? name : null;
};
/** התנאים שמוצאים את הפוסט של תיעוד: הגלריה שלו שובצה בפוסט, או שאותו קובץ תמונה מופיע בו */
export function unitPostFilters2029(doc) {
  const wps = [...new Set(doc.galleries.map((one) => one.wp).filter((wp) => Number.isSafeInteger(wp) && wp > 0 && wp < 10000))], file = doc.url && fileOf(doc.url), out = [];
  if (wps.length) {
    const any = `(${wps.join("|")})`, cont = "huge_it_gallery_like_cont_";
    // גלריה שהוטמעה כשהיא כבר מצוירת נושאת את מספר הגלריה ואחריו את מספר הפוסט, ולכן אורך המספר חייב להתאים לפוסט
    out.push({ by: "gallery", or: `content.match."huge_it_gallery id=.{0,6}${any}[^0-9]",and(wp_id.gte.10000,content.match."${cont}${any}[0-9]{5}[^0-9]"),and(wp_id.lt.10000,content.match."${cont}${any}[0-9]{4}[^0-9]")` });
  }
  if (file) out.push({ by: "picture", or: `content.like."*${file}*",image_url.like."*${file}*"` });
  return out;
}
const read = new Map();
/** הפוסטים שהתיעוד רשום בהם, מהמוקדם למאוחר. קריאה אחת, רק כשהתיעוד נפתח. */
export function readUnitPosts2029(client, doc) {
  if (!read.has(doc.id)) read.set(doc.id, Promise.all(unitPostFilters2029(doc).map(({ by, or }) => client.from("posts").select("id,wp_id,slug,title,date,source,link,tags").or(publicPostOnlyFilter()).or(or).order("date", { ascending: true }).limit(12)
    .then(({ data, error }) => { if (error) throw error; return (data || []).filter((row) => !["gpt-draft", "web"].includes(row.source)).map((row) => ({ by, row })); }))).then((lists) => {
    const posts = new Map();
    // אותה תמונה ממש קודמת לגלריה שלמה ששובצה בפוסט
    for (const { by, row } of [...lists].reverse().flat()) { const href = publicPostHref(row); if (href && !posts.has(row.id)) posts.set(row.id, { id: row.id, href, title: publicMediaTitle(row.title) || row.title, date: String(row.date || "").slice(0, 10), by }); }
    return [...posts.values()];
  }).catch((error) => { read.delete(doc.id); throw error; }));
  return read.get(doc.id);
}

/** השורות של היחידה. posts / map: null = עוד נקרא. draft = היחידה מאושרת ועוד לא פורסמה. */
export function recordUnit2029(doc, { value = null, routes = null, posts = null, map = null, draft = false, layered = false } = {}) {
  // בתמונה, מספר שרק מוזכר בה אינו מחבר אותה לעץ ולציר מעצמו: או שהוא המרכז שלה, או שהקורא בחר בו
  const center = value ?? momentCenter2029(doc)[0] ?? (doc.url ? null : doc.values[0]) ?? null, when = momentWhen2029(doc), rows = [];
  // תובנה שהיא מילים: המספרים שנכתבו בה הם הדלת הראשונה שלה. בתמונה הם כבר עומדים מעליה.
  const numbers = doc.url ? [] : [...new Set([...momentCenter2029(doc), ...doc.values])].filter((n) => n > 9).slice(0, 5);
  if (numbers.length) rows.push({ key: "numbers", name: numbers.length > 1 ? "המספרים" : "המספר", numbers, links: [] });
  const same = (posts || []).filter((one) => one.by === "picture"), whole = (posts || []).filter((one) => one.by === "gallery"), door = (one) => ({ to: one.href, text: `${one.title}${one.date ? `, ${one.date.slice(0, 4)}` : ""}` });
  // קודם הפוסט שהתמונה עצמה מופיעה בו. אחריו הפוסטים שבהם הגלריה כולה שובצה כשפורסמה, עם כל התמונות שנוספו איתה.
  const links = [...same.slice(0, 2), ...whole.slice(0, same.length ? 1 : 2)].map(door), left = same.length + whole.length - links.length;
  rows.push({ key: "post", name: same.length || !whole.length ? "הפוסט" : "הגלריה פורסמה בפוסט", links, wait: posts === null, say: posts === null ? "מחפש את הפוסט…" : links.length ? (left > 0 ? `ובעוד ${left === 1 ? "פוסט אחד" : `${left} פוסטים`}` : "") : doc.url ? "לא נמצא פוסט שהתמונה שובצה בו" : "לא נכתב עליה פוסט" });
  // מקורות ותיעודים קודמים שצורפו לתובנה, רק מה שסומן ואושר ויש לו כתובת
  const sources = (layered ? [] : doc.layer || []).filter((one) => one.href).map((one) => ({ to: one.href, text: one.ref || one.text }));
  if (sources.length) rows.push({ key: "sources", name: "המקורות והתיעודים שלפניה", links: sources.slice(0, 5) });
  if (center != null) {
    rows.push({ key: "tree", name: "בעץ האחד", links: [routes && { to: routes.tree, text: "מה מחובר ל־", value: center }, ...(routes?.topics || []).map((one) => ({ to: `/topic/${one.slug}`, text: arrowsInOrder2029(one.title) }))].filter(Boolean) });
    rows.push({ key: "axis", name: "ציר ההתגלות", links: [{ to: `/timeline?number=${center}`, text: "הציר של ", value: center }] });
    rows.push({ key: "map", name: "מפת המציאות", links: (map || []).map((one) => ({ to: one.href, text: one.label })), say: map === null ? "בודק…" : map.length ? "" : `אין עדיין יחידה במפה על ${center}`, wait: map === null });
    rows.push({ key: "talk", name: "קהילת הרמז", links: [{ to: `/number/${center}`, text: "הדיון על ", value: center }], say: "בדף המספר, תחת ״כאן״" });
  }
  rows.push({ key: "news", name: "העדכונים", links: [], say: draft ? "תיכנס עם הפרסום" : doc.arrived ? `נוסף ${when.dated && when.added ? when.added.civil : when.civil}` : "מהארכיון, לא הוכרז כעדכון חדש" });
  return rows.filter((one) => one.links.length || one.numbers || one.say);
}

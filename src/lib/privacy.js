// 🕶️ מצב אנונימי — חיפוש בלי שמירה בהיסטוריה האישית/הקיר.
// החלטת ZURIEL 25.12.2026: "להמשיך לספור, בלי המילה ובלי המספר". החיפוש לא נשמר (search_log); הפעולה נספרת, והתוכן יורד ב־measurement2029.js.
// נשמר ב-sessionStorage בלבד (לא בין דפדפנים) — בחירה מודעת לכל סשן, לא מתג דביק קבוע.
const KEY = "anon-search";
const subs = new Set();
let memory = false; // a browser that refuses storage still keeps the choice until the page is closed

export function isAnon() {
  if (memory) return true;
  try { return sessionStorage.getItem(KEY) === "1"; } catch { return false; }
}
export function setAnon(on) {
  memory = !!on;
  try { on ? sessionStorage.setItem(KEY, "1") : sessionStorage.removeItem(KEY); } catch { /* ignore */ }
  subs.forEach(fn => { try { fn(!!on); } catch { /* ignore */ } });
}
export function onAnonChange(fn) { subs.add(fn); return () => subs.delete(fn); }

// 🕶️ מצב אנונימי — חיפוש בלי שמירה בהיסטוריה האישית/הקיר.
// החלטת ZURIEL 25.12.2026: במצב פרטי הספירות ממשיכות, בלי המילה ובלי המספר; המילה לא נשמרת בחיפושים (search_log)
// ולא תיכנס לקיר המילים. בלי מצב פרטי החיפוש נשמר בחיפושים.
// נשמר ב-sessionStorage בלבד (לא בין דפדפנים) — בחירה מודעת לכל סשן, לא מתג דביק קבוע.
const KEY = "anon-search";
const subs = new Set();

export function isAnon() {
  try { return sessionStorage.getItem(KEY) === "1"; } catch { return false; }
}
export function setAnon(on) {
  try { on ? sessionStorage.setItem(KEY, "1") : sessionStorage.removeItem(KEY); } catch { /* ignore */ }
  subs.forEach(fn => { try { fn(!!on); } catch { /* ignore */ } });
}
export function onAnonChange(fn) { subs.add(fn); return () => subs.delete(fn); }

// The trend board of /stats (ZURIEL 337, 29.12.2026): trends first, and a press opens what people look for in that room. Pure functions: no network, no clock, nothing stored.
// Every figure is of the public readers the page already asks (research_pulse_2029 168/720/336, research_open_activity_2029). A direction of a room is shown only when the server
// checked that it holds without any one visitor (`moves`); until it does, the room stands without a direction.
import { checkedTrend, priorWeeks, weeklyTrend, BEHAVIOUR_FLOOR } from "./weeklyTrend2029.js";

/** `section`: a section of the pulse. `total`: a measure of the pulse, where the room is used and not only opened. `family`: its items in the open activity. */
export const TREND_ROOMS = Object.freeze([
  { id: "number", name: "מספרים", section: "number", unit: "כניסות", href: "/number", family: "number" },
  { id: "calculator", name: "גימטריה", total: "computes", unit: "חישובים", href: "/gematria", searched: true },
  { id: "els", name: "חיפוש בצופן", total: "els_searches", unit: "חיפושים", href: "/code" },
  { id: "cipher", name: "ספריית הצפנים", section: "cipher", unit: "כניסות", href: "/codes", family: "cipher" },
  { id: "posts", name: "מאמרים", section: "posts", unit: "כניסות", href: "/post", family: "post", second: "topic" },
  { id: "videos", name: "סרטונים", section: "videos", unit: "כניסות", href: null, family: "video" },
  { id: "books", name: "ספרים", section: "books", unit: "כניסות", href: "/books" },
  { id: "world", name: "עולם", section: "world", unit: "כניסות", href: "/world" },
  { id: "community", name: "קהילה", section: "community", unit: "כניסות", href: "/community" },
  { id: "heichal", name: "היכל", section: "heichal", unit: "כניסות", href: "/heichal", gated: true },
].map(Object.freeze));
export const SITE_LIKE = 15, ODD_GAP = 40; // points of percentage between a room and the whole site
const he = n => Number(n).toLocaleString("he-IL");
const whole = n => (Number.isSafeInteger(n) && n > 0 ? n : 0);
const figure = (d, room) => (room.total ? whole(d?.totals?.human?.[room.total]) : whole((d?.sections || []).find(x => x.section === room.section)?.views));

function compare(week, month, read, moves, key) {
  const weeks = priorWeeks(week, month), recent = read(week), prior = read(month) - recent;
  if (!weeks || recent < BEHAVIOUR_FLOOR || prior < BEHAVIOUR_FLOOR) return null;
  return checkedTrend(weeklyTrend(recent, Math.round(prior / weeks), { minEarlier: BEHAVIOUR_FLOOR }), moves, key);
}

/** `checked`: the server says which directions do not hang on one visitor. Without it no room has a direction, and the page says so. */
export function trendBoard(week, month) {
  if (week?.version !== 1 || month?.version !== 1) return null;
  const moves = month.moves && typeof month.moves === "object" ? month.moves : null;
  const views = d => whole(d?.totals?.human?.page_views), site = compare(week, month, views, null);
  const rooms = TREND_ROOMS.map(room => {
    const value = figure(week, room), trend = moves ? compare(week, month, d => figure(d, room), moves, room.total || room.section) : null;
    const gap = trend?.pct != null && site?.pct != null ? trend.pct - site.pct : null;
    return { ...room, value: value >= BEHAVIOUR_FLOOR ? value : null, trend, gap, odd: gap !== null && trend.dir !== "flat" && Math.abs(gap) >= ODD_GAP };
  });
  return { rooms, site, checked: Boolean(moves) };
}

const ADDED = Object.freeze([["posts", "מאמר חדש", "מאמרים חדשים", "/post"], ["codes", "צופן חדש", "צפנים חדשים", "/codes"], ["contributions", "תרומת מחקר חדשה", "תרומות מחקר חדשות", null]]);
/** Rising, falling, new and unusual, each at most four. The numbers come from the list that only three different visitors or more can enter. */
const LATER = "יוצג כשהבדיקה תופעל";
export function trendLanes(board, trends, week) {
  const room = r => ({ key: r.id, text: r.name, room: r.id }), number = x => ({ key: "n" + x.n, text: he(x.n), href: "/number/" + x.n });
  const size = r => Math.abs(r.trend?.pct ?? 0), rooms = dir => (board?.rooms || []).filter(r => r.trend?.dir === dir).sort((a, b) => size(b) - size(a)).map(room);
  const numbers = turn => (trends?.numbers || []).filter(x => x.turn === turn).map(number), mix = (dir, turn) => { const n = numbers(turn).slice(0, 2); return [...rooms(dir).slice(0, 4 - n.length), ...n]; };
  return [
    { id: "up", title: "מתחזק", items: mix("up", 1), none: board?.checked ? "אין עלייה ברורה השבוע" : LATER },
    { id: "down", title: "נחלש", items: mix("down", -1), none: board?.checked ? "אין ירידה ברורה השבוע" : LATER },
    { id: "new", title: "חדש", items: ADDED.filter(([key]) => whole(week?.added?.[key])).map(([key, one, many, href]) => ({ key, text: week.added[key] === 1 ? one : `${he(week.added[key])} ${many}`, href })), none: "לא נוסף תוכן השבוע" },
    { id: "odd", title: "חריג", items: (board?.rooms || []).filter(r => r.odd).sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap)).slice(0, 4).map(room), none: board?.checked ? "כל החדרים נעים כמו האתר" : LATER },
  ];
}

/** What stands beside a room (ZURIEL 29.12.2026): the exact count is the administrator's; everyone else reads how the week stands against an average week. */
export function roomWords(room, exact = false) {
  if (exact) return room.value ? `${he(room.value)} ${room.unit} השבוע` : "עוד אין די פעילות";
  const t = room.trend;
  return !t ? (room.value ? "החדר היה פעיל השבוע" : "עוד אין די פעילות") : t.dir === "flat" || t.pct == null ? "דומה לשבוע ממוצע" : `${he(Math.abs(t.pct))}% ${t.dir === "up" ? "יותר" : "פחות"} משבוע ממוצע`;
}
/** What Raziel says about a room, or about the whole site when no room is open. Rules only: no model and no tokens. It says what it leans on, and what is not known. */
export function explainTrend(board, room = null, exact = false) {
  const site = board?.site;
  if (!room) {
    const word = !site || site.pct == null ? "אין עדיין די שבועות להשוואה של כלל האתר." : site.dir === "flat" || Math.abs(site.pct) < 5 ? "הכניסות לאתר דומות לשבוע ממוצע." : `הכניסות לאתר ${site.dir === "up" ? "עלו" : "ירדו"} ב־${he(Math.abs(site.pct))}% מול שבוע ממוצע.`;
    const odd = (board?.rooms || []).filter(r => r.odd).map(r => r.name);
    return { say: odd.length ? `${word} ${odd.length === 1 ? `${odd[0]} נע אחרת מהאתר.` : `${odd.slice(0, 3).join(", ")} נעים אחרת מהאתר.`}` : word, note: "ההשוואה היא בין שבעת הימים האחרונים לשבוע ממוצע בשלושת השבועות שלפניהם." };
  }
  const t = room.trend;
  if (!board.checked) return { say: !room.value ? "עוד אין די פעילות להצגה." : exact ? `${he(room.value)} ${room.unit} בשבעת הימים האחרונים.` : "החדר היה פעיל בשבעת הימים האחרונים.", note: "הכיוון יוצג אחרי שהשרת יבדוק שהוא אינו תלוי במבקר אחד." };
  if (!t) return { say: `${exact && room.value ? `${he(room.value)} ${room.unit} השבוע. ` : ""}אין כיוון ברור.`, note: "אין מספיק פעילות או שבועות להשוואה, או שהכיוון תלוי במבקר אחד." };
  const head = exact ? `${he(t.recent)} ${room.unit} השבוע, מול ${he(t.earlier)} בשבוע ממוצע קודם.` : `${room.unit} השבוע: ${roomWords(room)}.`;
  if (t.dir === "flat") return { say: `${head} אין שינוי של ממש.`, note: "הבדל של פחות מ־10% אינו נחשב שינוי." };
  const gap = room.gap, why = gap === null ? "" : Math.abs(gap) < SITE_LIKE ? " השינוי דומה לזה של כלל האתר, ולכן אינו מיוחד לחדר."
    : t.dir === "up" ? (gap > 0 ? " העלייה חזקה מזו של כלל האתר, ולכן היא שייכת לחדר עצמו." : " האתר כולו עלה יותר.")
      : gap < 0 ? " הירידה חדה מזו של כלל האתר, ולכן היא שייכת לחדר עצמו." : " האתר כולו ירד יותר.";
  return { say: head + why, note: "הכיוון נשמר גם בלי כל מבקר יחיד. המדידה אינה אומרת מדוע זה קרה." };
}

/** Where the light stands on the thread: 0 is a fall of 100% or more, .5 the average week, 1 a rise of 100% or more. */
export const threadPlace = trend => (trend?.pct == null ? null : (Math.max(-100, Math.min(100, trend.pct)) + 100) / 200);

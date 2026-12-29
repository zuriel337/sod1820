// The model of the activity hall (ZURIEL 337, 25.12.2026). Pure: public answers in, quantities out. No network, no clock, nothing stored.
// Everything here was already public on /stats: section views, crawler hits, what was added, what was opened, and what people research by place (never a count, never a name).
import { pulseUsable } from "../../lib/researchPulse2029.js";
import { openActivityModel } from "../../lib/researchOpenActivity2029.js";

export const HALL_WINDOWS = Object.freeze([[24, "ביממה"], [168, "השבוע"], [720, "החודש"]]);
export const HALL_WORDS = Object.freeze(Object.fromEntries(HALL_WINDOWS));
export const HALL_STATIONS = Object.freeze([
  ["site", "ההיכל", "כל עצם כאן הוא נתון אמיתי. גוררים כדי לסובב, ונוגעים בעמוד, במנורה או בנר כדי לדעת מה הוא."],
  ["sections", "מדורים", "עמוד לכל מדור. ככל שצפו בו יותר, הוא גבוה יותר. נספרות רק צפיות שסווגו כאנושיות."],
  ["numbers", "מספרים", "מנורה לכל מספר שנחקר עכשיו. סביבה אור קטן לכל ביטוי חדש שהתגלה בו."],
  ["open", "מה נפתח", "נר לכל דף שנפתח בשבוע האחרון, גם פעם אחת. נר גבוה נפתח יותר פעמים."],
  ["added", "מה נוסף", "אור לכל הודעה בקהילה, ספר לכל פוסט ומגילה לכל צופן חדש."],
  ["crawlers", "סורקים", "גוגל, בינה מלאכותית ורשתות. אלה מכונות ולא אנשים, ולכן הן עומדות מחוץ לחומה ובקנה מידה משלהן."],
  ["since", "מאז 2015", "הכתר. ככל שנצפו יותר דפים לאורך השנים, יש בו יותר ניצוצות."],
]);
// A section that has a room of its own opens it; the others are only named.
const ROOMS = Object.freeze({ community: "/community", posts: "/post", home: "/", calculator: "/gematria", els: "/code", world: "/world", videos: "/videos", cipher: "/codes", books: "/books", now: "/now" });
export const MAX_GLOBES = 16, MAX_CANDLES = 600;
const whole = n => (Number.isSafeInteger(n) && n > 0 ? n : 0);

function names(windows, pick, key, value, known) {
  const top = new Map();
  for (const w of windows) for (const row of pick(w) || []) if (known(row[key])) top.set(row[key], Math.max(top.get(row[key]) || 0, whole(row[value])));
  return [...top].filter(([, n]) => n).sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

/** `pulses`: { 24, 168, 720 } as the reader answered; `trends`: the 336h answer; `latest`: the newest published discoveries; `open`: the open activity of the week. */
export function hallModel({ pulses = {}, trends = null, latest = [], open = null, sections = {}, bots = {} }) {
  const hours = HALL_WINDOWS.map(([h]) => h).filter(h => pulseUsable(pulses[h]) && pulses[h].hours === h), all = hours.map(h => pulses[h]);
  if (!all.length) return null;
  const rooms = names(all, w => w.sections, "section", "views", id => Boolean(sections[id])), robots = names(all, w => w.crawlers?.by_bot, "bot", "hits", Boolean);
  const views = (rows, key, value, ids) => ids.map(id => whole((rows || []).find(r => r[key] === id)?.[value]));
  const windows = Object.fromEntries(hours.map((h, i) => { const w = all[i]; return [h, { sections: views(w.sections, "section", "views", rooms), bots: views(w.crawlers?.by_bot, "bot", "hits", robots), served: whole(w.crawlers?.served),
    added: { community_messages: whole(w.added?.community_messages), posts: whole(w.added?.posts), codes: whole(w.added?.codes) } }]; }));
  const globes = new Map(), globe = n => globes.get(n) || globes.set(n, { n, place: null, level: null, words: [] }).get(n);
  if (pulseUsable(trends) && trends.hours === 336) for (const x of trends.numbers || []) if (whole(x.n) && whole(x.place)) Object.assign(globe(x.n), { place: x.place, level: x.place === 1 ? 0 : x.place <= 3 ? 1 : 2 });
  for (const x of latest || []) if (whole(Number(x?.value)) && x.phrase) { const g = globe(Number(x.value)); if (!g.words.includes(x.phrase)) g.words.push(x.phrase); }
  const opened = openActivityModel(open), families = opened?.families || [], items = families.flatMap(f => [...f.popular, ...f.seen].map(x => [f.key, x.text, x.opens, x.href])), total = families.reduce((s, f) => s + f.items, 0);
  return { hours, windows, sections: rooms.map(id => [sections[id], ROOMS[id] || null]), bots: robots.map(id => bots[id] || id),
    globes: [...globes.values()].slice(0, MAX_GLOBES), open: { total: Math.min(total, MAX_CANDLES), all: total, items: items.slice(0, MAX_CANDLES), families: families.map(f => [f.name, f.items]) },
    since: { views: whole(all.at(-1).history?.views_total) } };
}

const nf = n => Number(n).toLocaleString("he-IL"), share = (n, all) => `${Math.max(1, Math.round(100 * n / (all || 1)))}%`;
/** What an object says when it is touched: [title, line, address]. */
/** `exact`: the counts of entries and openings, for the administrator only (ZURIEL 29.12.2026); everyone else reads a share or a plain fact. */
export function hallWords(data, hours, kind, i, item = null, exact = true) {
  const w = data.windows[hours], when = HALL_WORDS[hours];
  if (kind === "section" && !exact) { const all = w.sections.reduce((n, v) => n + v, 0); return [data.sections[i][0], w.sections[i] ? `${share(w.sections[i], all)} מהצפיות ${when}` : `כמעט לא נצפה ${when}`, data.sections[i][1]]; }
  if (kind === "candle" && item && !exact) return [item[0] === "number" ? `המספר ${item[1]}` : item[1], "נפתח השבוע", item[3]];
  if (kind === "section") return [data.sections[i][0], w.sections[i] ? `${nf(w.sections[i])} צפיות ${when}` : `פחות מ־10 צפיות ${when}`, data.sections[i][1]];
  if (kind === "globe") { const g = data.globes[i]; return [nf(g.n), [g.place === 1 ? "הנחקר ביותר בשבועיים האחרונים" : g.place ? `מקום ${g.place} בין הנחקרים בשבועיים האחרונים` : "", g.words.length ? `חדש: ${g.words.join(", ")}` : ""].filter(Boolean).join(". "), `/number/${g.n}`]; }
  if (kind === "bot") return [data.bots[i], w.bots[i] ? `${nf(w.bots[i])} דפים הוגשו ${when}` : `לא נרשמה סריקה ${when}`, null];
  if (kind === "candle") return item ? [item[0] === "number" ? `המספר ${item[1]}` : item[1], item[2] === 1 ? "נפתח פעם אחת השבוע" : `נפתח ${nf(item[2])} פעמים השבוע`, item[3]] : ["דף באתר", "נפתח השבוע ואינו ברשימה המפורטת", null];
  if (kind === "added") return [`נוסף לאתר ${when}`, [[w.added.community_messages, "הודעות"], [w.added.posts, "פוסטים"], [w.added.codes, "צפנים"]].filter(x => x[0]).map(([n, t]) => `${nf(n)} ${t}`).join(", ") || "עוד לא נוסף דבר", null];
  return exact ? [`${nf(data.since.views)} צפיות מאז 2015`, "כל ניצוץ בכתר הוא אלף צפיות", null] : ["מאז 2015", "ככל שנצפו יותר דפים, יש בכתר יותר ניצוצות", null];
}
/** The names that float beside the objects of a station; the first ones win a collision. [kind, index, name, figure, station to go to] */
export function hallLabels(data, hours, station, exact = true) {
  const w = data.windows[hours], all = w.sections.reduce((n, v) => n + v, 0), seen = v => (exact ? nf(v) : share(v, all)), top = (list, n) => list.map((v, i) => [v, i]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).slice(0, n);
  if (station === "site") return [["crown", 0, "מאז 2015", exact ? nf(data.since.views) : "", "since"], ["added", 0, "מה נוסף", "", "added"], ...(data.globes.length ? [["globes", 0, "מספרים", "", "numbers"]] : []), ...(data.open.all ? [["open", 0, "מה נפתח", nf(data.open.all), "open"]] : []), ["wall", 0, "סורקים", "", "crawlers"], ...top(w.sections, 3).map(([v, i]) => ["section", i, data.sections[i][0], seen(v)])];
  if (station === "sections") return top(w.sections, 12).map(([v, i]) => ["section", i, data.sections[i][0], seen(v)]);
  if (station === "numbers") return data.globes.map((g, i) => ["globe", i, nf(g.n), "", null, (g.place || 9) - g.words.length]).sort((a, b) => a[5] - b[5]).map(x => x.slice(0, 4));
  if (station === "added") return [["added", 0, HALL_WORDS[hours], `${nf(w.added.community_messages)} הודעות`]];
  if (station === "crawlers") return top(w.bots, 12).map(([v, i]) => ["bot", i, data.bots[i], nf(v)]);
  return [];
}

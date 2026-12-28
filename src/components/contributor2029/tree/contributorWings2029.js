// The branches of a writer's tree, from the public view the page already holds (337, 25.12.2026). A branch exists only for material that is really there; its number is the number of
// rows the branch opens, and it is left out while it is not fully known. What hangs on a branch is taken from its own rows: numbers, topics, or the months of its material.
import { selectContributorItems } from "../publicContributor2029Model.js";
import { contributorMaterial2029 } from "./contributorMaterial2029.js";

export const WING_ORDER = Object.freeze(["sources", "gematria", "topics", "findings", "writings", "ciphers", "reality", "media", "community"]);
const number = (value) => value.toLocaleString("he-IL"), MONTH = new Intl.DateTimeFormat("he-IL", { month: "long", timeZone: "Asia/Jerusalem" });

/** The months of a branch, newest first, each leading to its newest item. */
export function monthsOf(rows, most, complete = true) {
  const months = new Map();
  for (const row of rows) { const key = /^\d{4}-\d\d/.test(row.date || "") ? row.date.slice(0, 7) : null; if (key) { const month = months.get(key) || { key, first: row, count: 0 }; if (row.date > month.first.date) month.first = row; month.count += 1; months.set(key, month); } }
  const all = [...months.values()].sort((a, b) => b.key.localeCompare(a.key)), top = Math.max(1, ...all.map((month) => month.count));
  return all.slice(0, most).map((month) => ({ key: month.key, item: month.first.id, label: `${MONTH.format(new Date(`${month.key}-15T12:00:00Z`))}${month.key.slice(0, 4) === all[0].key.slice(0, 4) ? "" : ` ${month.key.slice(0, 4)}`}`, name: !complete ? "" : month.count > 1 ? `${number(month.count)} חומרים` : "חומר אחד", weight: Math.sqrt(month.count / top), month: true }));
}

/** Rows of a branch, or null while the page does not know them all. */
export function wingCount(view, id) {
  if (!view || view.opening || view.partial && id !== "gematria") return null;
  if (id === "community") return null;
  const rows = selectContributorItems(view, id, "newest").rows.length;
  if (view.deferred && !["gematria"].includes(id)) return null;
  if (id === "findings" && view.findingsScope === "tree" && !view.findings?.complete) return view.findings?.total != null ? view.findings.total + view.items.filter((item) => item.type === "findings" && item.kind !== "finding").length : null;
  return rows;
}

export function contributorWings(view, sections, { requested = null, page = 0, narrow = true } = {}) {
  const model = contributorMaterial2029(view), titles = new Map(sections), most = narrow ? 14 : 26, few = narrow ? 7 : 12;
  const numbers = model.numbers, turned = numbers.length > most ? numbers.slice(page * most % numbers.length).concat(numbers).slice(0, most) : numbers, heavy = Math.max(1, ...numbers.map((entry) => entry.rows.length + entry.mentions.length * .5));
  return WING_ORDER.filter((id) => titles.has(id)).map((id) => {
    const rows = selectContributorItems(view, id, "newest").rows, count = wingCount(view, id);
    // Findings that are only the gematria and the ciphers again are not a second branch; the address still opens them.
    const twice = id === "findings" && rows.length > 0 && count !== null && count === rows.length && rows.every((item) => ["gematria", "ciphers"].includes(item.kind));
    if (!view.sections && id !== requested && (twice || (rows.length === 0 && (id !== "findings" || count === 0)))) return null;
    const wing = { id, title: titles.get(id), count: count ?? rows.length, countText: count ? number(count) : "" };
    if (id === "gematria") return { ...wing, fruitsLabel: "המספרים של החוקר", more: Math.max(0, numbers.length - most), fruits: turned.map((entry) => ({ key: `n${entry.value}`, value: entry.value, label: String(entry.value), weight: Math.sqrt((entry.rows.length + entry.mentions.length * .5) / heavy) })) };
    if (id === "topics") return { ...wing, fruitsLabel: "הטופיקים", fruits: model.topics.slice(0, few).map((topic) => ({ key: topic.id, label: topic.value === null ? "" : String(topic.value), name: topic.name.split(/\s*[·:(]/u)[0].slice(0, 34), href: topic.href, weight: .3 })) };
    return { ...wing, fruitsLabel: "לפי חודשים", fruits: rows.length > 1 ? monthsOf(rows, few, count !== null) : [] };
  }).filter(Boolean);
}

/** The rows of the list, day by day; a list that is not ordered by time stays one row after another. */
export function daysOf(rows, sort) {
  const days = [];
  for (const row of rows) { const key = ["newest", "oldest"].includes(sort) ? /^\d{4}-\d\d-\d\d/.test(row.date || "") ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date(row.date)) : "none" : row.id, last = days.at(-1); if (last?.key === key) last.items.push(row); else days.push({ key, date: row.date, items: [row] }); }
  return days;
}

/** On a wide screen, days that hold one thing each stand in turn on the two sides of the river instead of one under another. Every other day keeps the whole width. */
export function courseOf(days, wide) {
  const course = [];
  for (const day of days) { const alone = wide && day.items.length === 1 && day.items[0].kind !== "gematria" && day.items[0].type !== "topics" && !Number.isSafeInteger(day.items[0].value), last = course.at(-1); if (alone && last?.run) last.run.push(day); else course.push(alone ? { key: day.key, run: [day] } : { key: day.key, day }); }
  let sole = 0; return course.map((part) => part.run ? { ...part, side: part.run.length === 1 ? sole++ % 2 : 0 } : part);
}

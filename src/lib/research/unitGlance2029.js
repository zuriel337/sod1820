// The newest unit of a Post, as the unit itself tells it: its expressions and results, its verse, its words and its own picture (Design V2 §14.14–14.15).
// It reads the marks the Post already carries (publishing_conventions, "יחידות תוכן חיות"). Nothing is calculated, completed or guessed here.
// Two proofs that a unit was added, and no other: a row of the registry (postSourceUpdates2029.js), or the words "נוסף לפוסט ב־" with a date inside the unit.
// A change date of the Post, or a date the text happens to mention, proves nothing.
import { publicPostUnitHref } from "../publicPostUrls.js";
import { hasSuppressedPublicPostTag, publicPostOnlyFilter } from "./publicPostBoundary.js";
import { PROVEN_POST_SOURCE_UPDATES } from "./postSourceUpdates2029.js";
import { getPublicResearchClient } from "./researchViewMode.js";

const SHOWN = 3, KEPT = 5 * 60 * 1000, WAIT = 8000, DAY = /^\d{4}-\d{2}-\d{2}$/;
const words = node => String(node?.textContent || "").replace(/\s+/g, " ").trim();
const whole = value => /^\d[\d,]*$/.test(String(value ?? "").trim()) ? Number(String(value).replace(/,/g, "")) : null;
const israelDay = time => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(new Date(time));

/** The equations of a unit in the order they were written, each expression once. */
function equationsOf(open) {
  const found = [], add = (phrase, value, method) => {
    const text = String(phrase || "").trim(), name = !method || method === "רגיל" ? null : method;
    if (text && value != null && !found.some(one => one.phrase === text && one.value === value && one.method === name)) found.push({ phrase: text, value, method: name });
  };
  for (const node of open("[data-expression][data-result],p,li")) {
    if (node.hasAttribute("data-expression")) { add(node.getAttribute("data-expression"), whole(node.getAttribute("data-result")), node.getAttribute("data-method")); continue; }
    if (node.querySelector("[data-expression]") || node.querySelectorAll("[data-gem]").length !== 1) continue;
    const plain = /^([^=]{2,60}?)\s*=\s*(\d[\d,]*)$/.exec(words(node));
    if (plain && whole(plain[2]) === whole(node.querySelector("[data-gem]").getAttribute("data-gem"))) add(plain[1], whole(plain[2]), null);
  }
  return found;
}

function glanceOf(unit, at) {
  const shut = node => { const box = node.closest("details,[hidden]"); return Boolean(box && unit.contains(box)); };
  const open = selector => [...unit.querySelectorAll(selector)].filter(node => !shut(node));
  const all = equationsOf(open), equations = all.slice(0, SHOWN), values = new Set(all.map(one => one.value));
  const verse = words(open("blockquote")[0]) || null, place = verse && open("a[href]").find(a => /(^|\.)sefaria\.org(\.il)?$/.test(a.hostname));
  // What it says: the first paragraph of its own words. A line of links, a date, a caption or an equation is not it.
  const text = open("p").find(p => !p.closest("blockquote,figure") && !p.querySelector("time") && !p.hasAttribute("data-expression")
    && !/=\s*\d[\d,]*$/.test(words(p)) && words(p).length - [...p.querySelectorAll("a")].reduce((n, a) => n + words(a).length, 0) >= 24);
  const media = open("img[src],video").map(node => node.getAttribute(node.localName === "img" ? "src" : "poster")).find(src => /^(https:\/\/|\/(?!\/))/.test(src || ""));
  const title = words(open("h2,h3,h4")[0]) || null;
  // "יעקב אשר = 683" over a line that says the same: the line itself is the name.
  const told = title && all.length && title.split("=").every(part => all.some(one => one.phrase === part.trim() || one.value === whole(part)));
  return { id: unit.id, at, title: told ? null : title, equations, more: all.length - equations.length, meet: all.length > 1 && values.size === 1 ? all[0].value : null,
    verse, verseAt: place ? words(place) : null, text: text ? words(text) : null, picture: media || null, video: open("video").length > 0 };
}

/** The unit added last to one Post, or null. `proofs` = the registry rows of the same Post; their time is the exact one. */
export function newestUnitGlance(body, { proofs = [], now = Date.now() } = {}) {
  const today = israelDay(now), units = new Map();
  for (const time of body.querySelectorAll("section[id] time[datetime]")) {
    const day = time.getAttribute("datetime"), unit = time.closest("section[id]");
    if (words(time).startsWith("נוסף לפוסט") && DAY.test(day) && day <= today) units.set(unit.id, { at: day, day });
  }
  for (const proof of proofs) if (Date.parse(proof.updatedAt) <= now) units.set(proof.targetId, { at: proof.updatedAt, day: israelDay(proof.updatedAt) });
  const last = [...units].map(([id, one]) => ({ id, ...one, unit: /^[-a-z0-9]+$/.test(id) ? body.getElementById(id) : null })).filter(one => one.unit)
    // On the same day an exact time comes after a day with no hour only if it is registered: both are of that day, and the order of the Post decides.
    .sort((a, b) => b.day.localeCompare(a.day) || (DAY.test(a.at) || DAY.test(b.at) ? 0 : Date.parse(b.at) - Date.parse(a.at)))[0];
  return last ? glanceOf(last.unit, last.at) : null;
}

const FIELDS = "id,title,slug,tags,source,link,wp_id,content";
async function fromServer(id) {
  const { data, error } = await getPublicResearchClient().from("posts").select(FIELDS).eq("id", id).eq("home_hidden", false).or(publicPostOnlyFilter())
    .abortSignal(AbortSignal.timeout(WAIT)).maybeSingle();
  if (error) throw error;
  return !data || hasSuppressedPublicPostTag(data) || ["gpt-draft", "web"].includes(data.source) ? null : data;
}

/** The Post whose registered unit is the last one. It is known without the server. */
export const newestProvenPostId = (registry = PROVEN_POST_SOURCE_UPDATES) => Number(Object.entries(registry)
  .map(([id, rows]) => [id, Math.max(0, ...rows.map(row => Date.parse(row.updatedAt) || 0))]).sort((a, b) => b[1] - a[1])[0]?.[0]) || null;

/** What the registry says about a unit in words, for when the Post could not be read. */
export const registeredWords = (postId, unitId, registry = PROVEN_POST_SOURCE_UPDATES) => (registry[postId] || []).find(row => row.targetId === unitId)?.summary || null;

const kept = new Map();
/** What the last read of this Post said, while it is fresh; undefined when there is none. */
export const keptUnitGlance = (id, now = Date.now()) => { const was = kept.get(id); return was && now - was.at < KEPT ? was.glance : undefined; };
/** One read of one public Post, kept for five minutes. Rejects when it could not be read; null when the Post shows no added unit. */
export function readUnitGlance(id, { io = fromServer, parse = html => new DOMParser().parseFromString(html, "text/html"), proofs = PROVEN_POST_SOURCE_UPDATES[id] || [], now = Date.now() } = {}) {
  const was = kept.get(id);
  if (was && now - was.at < KEPT) return was.answer;
  const answer = Promise.resolve(io(id)).then(row => {
    const glance = row && newestUnitGlance(parse(row.content || ""), { proofs, now });
    // A station inside a unit opens at the start of its unit, as every ordinary entry does (journal 237af124).
    return glance ? { ...glance, postId: id, href: publicPostUnitHref(row, proofs.find(proof => proof.targetId === glance.id)?.parentUnitId || glance.id) } : null;
  });
  const entry = { at: now, answer };
  kept.set(id, entry);
  answer.then(glance => { entry.glance = glance; }, () => kept.delete(id));
  return answer;
}

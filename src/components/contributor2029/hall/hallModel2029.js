// What a researcher's hall shows, from the same public view the page already holds. It reads nothing, scores nothing and invents no link: a number is joined to a topic
// only when the topic's own title opens with it, and to a message only when the message itself writes it as a result ("= 287", "=287" or "(287)").
const MARKS = /[*_~`]+/g, PLACEHOLDER = /^(?:📷 עדכון|🎬 עדכון וידאו|עדכון|תמונה מהמקור|סרטון מהמקור|קישור מהמקור|עדכון מהמקור)$/u;
export const cleanWords = (value) => String(value || "").replace(/\r/g, "").replace(MARKS, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
const words = (item) => { const text = cleanWords(item.communityBody || item.summary); return PLACEHOLDER.test(text) ? "" : text; };
const headline = (item) => { const text = cleanWords(item.title).split("\n")[0]; return PLACEHOLDER.test(text) ? "" : text; };
const day = (value) => /^\d{4}-\d\d-\d\d/.test(value || "") ? value.slice(0, 10) : null;
const KIND = { message: "הודעה", contribution: "תרומה", post: "מאמר", ciphers: "צופן", gematria: "גימטריה", topic: "טופיק", finding: "ממצא" };
export const kindLabel = (item) => item.reality ? "תיעוד מציאות" : KIND[item.kind] || item.label || "חומר";
const VIDEO = /\.(mp4|webm|mov|m4v)([?#]|$)/i;

export function hallModel2029(view) {
  const works = (view.items || []).filter((item) => item.date).map((item) => ({ ...item, words: words(item), headline: headline(item), day: day(item.date),
    picture: item.mediaUrl && item.mediaType !== "video" && !VIDEO.test(item.mediaUrl) ? item.mediaThumb || item.mediaUrl : null, video: Boolean(item.mediaUrl) && (item.mediaType === "video" || VIDEO.test(item.mediaUrl)) }))
    .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
  const discoveries = view.discoveries?.availability === "ok" ? view.discoveries.history : [];
  const topics = works.filter((item) => item.type === "topics" && item.href).map((item) => { const [, value, rest] = item.headline.match(/^(\d{1,6})\s*[—–-]\s*(.+)$/u) || []; return { ...item, value: value ? Number(value) : null, name: rest || item.headline }; });
  const byValue = new Map();
  for (const row of discoveries) { const entry = byValue.get(row.value) || { value: row.value, rows: [], topic: null, mentions: [] }; entry.rows.push(row); byValue.set(row.value, entry); }
  for (const topic of topics) if (topic.value !== null && byValue.has(topic.value)) byValue.get(topic.value).topic ||= topic;
  for (const work of works) if (work.kind === "message" && work.words) for (const [, a, b] of work.words.matchAll(/=\s*(\d{2,6})(?!\d)|\((\d{2,6})\)/g)) { const entry = byValue.get(Number(a || b)); if (entry && entry.mentions.at(-1) !== work) entry.mentions.push(work); }
  const numbers = [...byValue.values()].sort((a, b) => b.rows.length - a.rows.length || b.mentions.length - a.mentions.length || b.value - a.value);
  const days = new Map();
  for (const work of works) if (work.day) days.set(work.day, [...(days.get(work.day) || []), work]);
  // Things that can stand alone in an open space: a picture, or words of their own.
  const showable = works.filter((item) => item.kind !== "gematria" && item.type !== "topics" && (item.picture || item.words || item.headline));
  return { name: view.profile.name, role: view.profile.role, bio: view.profile.bio, avatar: view.profile.avatar, since: view.firstPublicationAt, worldHref: view.worldHref,
    initial: Array.from(view.profile.name.trim())[0] || "", works, showable, pictures: showable.filter((item) => item.picture), texts: showable.filter((item) => item.words.length > 40), discoveries, topics, numbers,
    days: [...days].sort(([a], [b]) => b.localeCompare(a)).map(([date, items]) => ({ date, items })), tone: hallTone(view.identity?.id || view.profile.name) };
}
// Each researcher's own light inside the one royal language: a steady choice among the palette's existing roles, from the identity itself. It carries no rank or meaning.
export const HALL_TONES = Object.freeze(["sapphire", "violet", "teal", "amber", "rose"]);
export function hallTone(identity) { let sum = 0; for (const char of String(identity)) sum = (sum * 31 + char.codePointAt(0)) >>> 0; return HALL_TONES[sum % HALL_TONES.length]; }

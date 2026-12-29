// Synthetic Posts of "מימד חמש" for the tests and the demonstration (337): invented titles only, no real Post, person or picture.
const MEDIA = "https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/2029/video";
export const uuid = (id, part = 0) => `00000000-0000-4000-8000-${String(id * 10 + part).padStart(12, "0")}`;
export const video = (id, part = 0) => `<video controls playsinline preload="none" poster="${MEDIA}/${uuid(id, part)}/poster.jpg"><source src="${MEDIA}/${uuid(id, part)}/original.mp4" type="video/mp4"></video>`;
const words = "<p>שורה לדוגמה שנכתבה לבדיקה בלבד. היא ממלאת את מקומו של טקסט הפוסט ואינה אומרת דבר על תוכן אמיתי.</p>";
const day = value => `2026-12-${String(value).padStart(2, "0")}T09:00:00+00:00`;
export const post = (id, date, title, tags, more = {}) => ({ id, slug: `dim5-sample-${id}`, title: `${title} | מימד חמש`, excerpt: "", author: "בדרך לנצח", categories: ["מימד חמש"], tags: ["מימד חמש", ...tags],
  image_url: `${MEDIA}/${uuid(id)}/poster.jpg`, thumb_url: null, date: day(date), modified: day(date), source: null, link: null, wp_id: null, home_hidden: false, home_pinned: false, featured: false, ai_addition: null,
  content: `${words}${video(id)}${words}<h2>ראו גם</h2><p>המשך לדוגמה.</p>`, ...more });

export const base = Object.freeze([
  post(901, 1, "אור קטן בחלון", ["אור", "נשמה"]),
  post(902, 2, "הבחירה שבמחשבה", ["דמיון"]),
  post(903, 3, "שתי אותיות ומספר אחד", ["אותיות"]),
  post(904, 4, "ירח מעל הים", ["מעבר לכוכבים"]),
  post(905, 5, "שביט של חורף", ["מעבר לכוכבים"]),
  post(906, 6, "סליחה לפני השינה", ["אהבה", "סליחה"]),
  post(907, 7, "לב אחד ושני קולות", ["אחדות", "רגשות"], { content: `${words}${video(907)}${words}<section data-video-key="${uuid(907, 1)}"><h2>הקול השני</h2>${words}${video(907, 1)}</section>${words.repeat(6)}` }),
  post(908, 8, "מחשבה פותחת דלת", ["דמיון"], { author: "guest-sample • TikTok" }),
]);
const more = (...rows) => Object.freeze([...base.filter(row => !rows.some(one => one.id === row.id)), ...rows]);
const fresh = post(909, 20, "אור ראשון אחרי לילה ארוך", ["אור", "נשמה"]);
const edited = { ...fresh, title: "כוכב חדש בשמי הלילה | מימד חמש", tags: ["מימד חמש", "כוכבים", "חלל"] };
export const marked = { ...edited, tags: [...edited.tags, "2029-dim5-room-mind"] };
const again = { ...marked, title: "ירח מלא מעל העיר | מימד חמש", tags: ["ירח", ...marked.tags] };
export const quiet = post(910, 21, "ערב שקט", []);
export const hidden = post(911, 25, "טיוטה שאינה לציבור", ["טיוטה", "אור", "נשמה"]);

/** What happens to the entrance, one change after the other. room: the room to look at; what: said in the demonstration. */
export const steps = Object.freeze([
  { key: "before", what: "לפני: הסרטון החדש ביותר מוביל", rows: base, lead: "908", room: "mind" },
  { key: "new", what: "סרטון חדש נכנס, מוביל, ומקבל חדר לבדו", rows: more(fresh), lead: "909", room: "awakening" },
  { key: "edited", what: "הכותרת והתגיות נערכו, והסרטון עבר לחדר אחר", rows: more(edited), lead: "909", room: "universe" },
  { key: "manual", what: "החדר נקבע ידנית, והקביעה גוברת על החישוב", rows: more(marked), lead: "909", room: "mind" },
  { key: "kept", what: "עריכה נוספת לא משנה את הקביעה הידנית", rows: more(again), lead: "909", room: "mind" },
  { key: "unclear", what: "סרטון לא ברור מוביל כחדש, ממתין לשיוך ואינו בשום חדר", rows: more(again, quiet), lead: "910", room: null },
  { key: "removed", what: "הסרטון המוביל הוסר, והקודם חזר להוביל", rows: base, lead: "908", room: "mind" },
  { key: "private", what: "פריט שאינו לציבור לא מופיע בשום מקום", rows: more(hidden), lead: "908", room: "awakening" },
]);
export const bodies = rows => new Map(rows.filter(row => row.content.split("<video").length > 2).map(row => [String(row.id), row.content]));

// A drawn picture for each sample video (a sky and a hill), so no real picture is used.
const picture = seed => { const a = seed * 47 % 360, b = (a + 60) % 360;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${a} 55% 18%)"/><stop offset="1" stop-color="hsl(${b} 60% 52%)"/></linearGradient></defs><rect width="960" height="540" fill="url(#g)"/><circle cx="${200 + seed * 83 % 560}" cy="170" r="54" fill="hsl(${b} 80% 84%)"/><path d="M0 430Q240 ${330 + seed * 13 % 60} 480 420T960 390V540H0Z" fill="hsl(${a} 45% 12%)"/></svg>`; };
const FLAGS = ["lock_world", "lock_number", "lock_books", "lock_els", "lock_heichal", "lock_reality", "lock_name_reading", "lock_number_reading"].map(key => ({ key, enabled: false, mode: "all", message: null }));
/** Answers the site's public questions about Posts from the rows of the moment (rows(): so a test can change them between two visits). null: not a question for here. */
export function answer(rows, { url }) {
  const path = url.pathname, asked = decodeURIComponent(url.search.replace(/\+/g, " "));
  const media = /\/2029\/video\/00000000-0000-4000-8000-(\d+)\//.exec(path);
  if (media) return /\.mp4$/.test(path) ? null : { body: Buffer.from(picture(Number(media[1]) % 1000)), type: "image/svg+xml" };
  if (path === "/rest/v1/site_flags") return { body: FLAGS };
  if (path !== "/rest/v1/posts") return null;
  const value = pattern => pattern.exec(asked)?.[1], list = text => text.split(",").map(item => item.replace(/"/g, ""));
  let out = rows().filter(row => !row.tags.some(tag => ["טיוטה", "פורום"].includes(tag))).sort((a, b) => b.date.localeCompare(a.date) || a.id - b.id);
  const slug = /[?&]slug=(?:eq|in)\.\(?([^&)]+)/.exec(asked)?.[1], id = value(/[?&]id=eq\.(\d+)/), series = /and\(categories\.cs\.\{"?([^}"]+)"?\},author\.eq\."?([^")]+)"?\)/.exec(asked);
  if (slug) out = out.filter(row => list(slug).includes(row.slug)); if (id) out = out.filter(row => String(row.id) === id);
  if (series) out = out.filter(row => row.categories.includes(series[1]) && row.author === series[2]);
  const category = value(/[?&]categories=(?:cs|ov)\.\{"?([^}"]+)"?\}/), author = value(/[?&]author=eq\.([^&]+)/), tag = value(/[?&]tags=(?:cs|ov)\.\{"?([^}"]+)"?\}/);
  if (category) out = out.filter(row => row.categories.includes(category)); if (author) out = out.filter(row => row.author === author); if (tag) out = out.filter(row => row.tags.includes(tag));
  if (/home_hidden=eq\.false/.test(asked)) out = out.filter(row => !row.home_hidden); if (/ilike\.\*<video\*/.test(asked)) out = out.filter(row => /<video|tiktok\.com\/embed/.test(row.content)); if (/<video%<video/.test(asked)) out = out.filter(row => row.content.split("<video").length > 2);
  const from = Number(url.searchParams.get("offset") || 0), limit = Number(url.searchParams.get("limit") || 1000), part = out.slice(from, from + limit);
  return { body: part, headers: { "content-range": `${part.length ? `${from}-${from + part.length - 1}` : "*"}/${out.length}` } };
}

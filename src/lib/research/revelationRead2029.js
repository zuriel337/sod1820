// 337 · מה נקרא לציר ההתגלות: ארבעה מקורות ציבוריים יחד, ואחריהם הפוסטים והצפנים שהנושאים המאושרים קראו להם בשם. קריאה בלבד, כאורח, בלי פונקציית מסד חדשה.
// מקור שלא ענה נאמר בשמו, והציר נפתח עם השאר.
import { stripHtml } from "../format.js";
import { REVELATION_CIPHER_COLUMNS_2029 as CIPHER, buildRevelation2029, insightFocus2029, revelationFocus2029 } from "./revelation2029.js";
import { publicPostOnlyFilter, hasSuppressedPublicPostTag } from "./publicPostBoundary.js";

const PICTURE = "id,gallery_id,wp_gallery_id,image_url,thumb_url,published,min_tier,curator_hidden,occurred_at,stream_at,date_derived:ocr_meta->>date_derived,name,description,ordering,primary_value,all_values,related_values,source,image_type,tags,importance,ocr_text,gallery:galleries(id,name,wp_gallery_id)";
const POST = "id,wp_id,slug,link,title,date,tags,author,source";
const MESSAGE = "id,text,image_url,thumb_url,channel,status,page_only,expires_at,created_at,link_url,credit,seo_title,topics,group_source_intake_public";
const query = (table, params) => `${table}?${new URLSearchParams(params)}`;
const like = (column, text) => `${column}.ilike."*${String(text).replace(/["\\*%(),]/g, " ").trim()}*"`;
// תיעוד עם תמונה, או תובנה של הזרם שהיא מילים בלבד. המודל בודק שוב שיש בה מילים והיא ציבורית.
const SHOWN = "or(image_url.not.is.null,source.eq.update)";
const cleanPosts = (rows) => rows.filter((post) => !hasSuppressedPublicPostTag(post) && !["web", "gpt-draft"].includes(post.source));

function dayNames(hebrew) {
  if (!hebrew) return [];
  const [day, month] = hebrew.text.split(" ב"), letter = hebrew.day === 10 ? "י" : null; // "עשרה בטבת" נכתב גם "י׳ טבת"
  return [`${day} ב${month}`, ...(letter ? ["'", "׳"].flatMap((mark) => [`${letter}${mark} ${month}`, `${letter}${mark} ב${month}`]) : [])];
}
const postsOf = (focus) => query("posts", { select: POST, order: "date.asc", limit: "60",
  and: `(or(${[like("title", focus.number), `tags.cs.{"${focus.number}"}`, ...focus.codes.map((code) => like("title", code)), ...dayNames(focus.hebrew).map((name) => like("title", name)), ...(focus.day ? [like("title", focus.day.text)] : []), ...(focus.posts.length ? [`id.in.(${focus.posts.join(",")})`] : [])].join(",")}),or(${publicPostOnlyFilter()}))` });
/** מה מחפשים בתוך הטקסט של הפוסטים: הצופן בשמו, או הביטוי של הציר צמוד למספר. מילה לבדה או מספר לבדו אינם מספיקים. */
const saidOf = (focus) => [...focus.codes.slice(0, 2).map((code) => ({ code })), ...(focus.title ? [{ phrase: focus.title.phrase }] : [])];
const insideOf = ({ code, phrase }, number) => { const word = String(code || phrase).replace(/[^\p{L} ]/gu, "_"), near = word.replace(/_/g, "."), beside = `${near}[^0-9]{0,60}\\\\m${number}\\\\M|\\\\m${number}\\\\M[^0-9]{0,60}${near}`; return query("posts", { select: POST, order: "date.asc", limit: "80", and: `(content.like."*${word}*"${phrase ? `,content.match."${beside}"` : ""},or(${publicPostOnlyFilter()}))` }); };
const ciphersOf = (test) => query("els_records", { select: CIPHER, status: "eq.published", visibility: "eq.public", limit: "12", ...test });

// הממצאים של צבי, כשורות וכנושאים שנפתחו מהם בלבד, אינם עולים על הציר. הם נשארים בבתיהם: דף המספר, דף הנושא ודף החוקר.
const OFF_AXIS = "צבי (OPOC)", offAxis = (card) => [card.findings?.writer, card.created_by].filter(Boolean).every((name) => name === OFF_AXIS) && Boolean(card.created_by);
// הודעה שמצטטת שמות פנימיים של המערכת היא הערת עבודה, ולא תיעוד. היא נשארת בכתובת שלה.
const workNote = (row) => /\b(?:channel_updates|research_objects|gallery_images|els_records|topic_cards|work_log)\b/.test(String(row.text || ""));
/** דף אחד של ממצאי החוקרים, מהקורא הציבורי הקיים: הוא קובע מה מותר להציג ובאיזה מעמד. */
export async function readRevelationFindings2029(number, cursor = null) {
  const [{ fetchWorldPublicFindingsPage }, { getPublicResearchClient }, { ZVI_SOURCE_CONTRIBUTOR_ID }] = await Promise.all([import("./worldPublicFindingReader.js"), import("./researchViewMode.js"), import("./worldZviApprovedFindings2029.js")]);
  return fetchWorldPublicFindingsPage({ client: getPublicResearchClient(), value: number, cursor, pageSize: 50, numberMaterial: true, exceptContributorId: ZVI_SOURCE_CONTRIBUTOR_ID });
}
const WAIT = 6e3, soon = (reading) => { let clock; return Promise.race([reading, new Promise((_, fail) => { clock = setTimeout(fail, WAIT, new Error("late")); })]).finally(() => clearTimeout(clock)); }; // מקור איטי אינו מעכב את הציר
const pageOf = (page) => ({ rows: page?.rows || [], cursor: page?.hasMore ? page.nextCursor : null });
/** עוד דף של ממצאים, לפי בקשה: אותו ציר, עם מה שנוסף. */
export async function moreRevelation2029(axis, findings) {
  const next = pageOf(await findings(axis.focus.number, axis.cursor));
  const made = buildRevelation2029({ ...axis.given, findings: [...(axis.given.findings || []), ...next.rows] });
  return { ...made, focus: { ...made.focus, title: axis.focus.title, topic: axis.focus.topic }, missing: axis.missing, cursor: next.cursor }; // המוקד אינו מתחלף מול העיניים
}

export async function readRevelation2029(readRows, number, { stage = () => {}, findings = null } = {}) {
  const missing = [], found = findings ? soon(findings(number)).then(pageOf).catch(() => { missing.push("ממצאי החוקרים"); return pageOf(null); }) : pageOf(null), safe = (name, path) => readRows(path).catch((error) => { if (error?.name === "AbortError") throw error; missing.push(name); return []; });
  stage("קורא את התיעודים, הנושאים וההודעות");
  const [listed, pictures, numbered, spoken] = await Promise.all([
    safe("הנושאים", query("topic_cards_public", { select: "id,slug,title,subtitle,numbers,findings,image_ids,status,created_by,approved_at,quality,meter_score,highlight_numbers", status: "eq.approved", numbers: `cs.{${number}}`, order: "approved_at.asc" })),
    safe("התיעודים", query("gallery_images", { select: PICTURE, published: "eq.1", min_tier: "eq.0", curator_hidden: "not.is.true", and: `(or(primary_value.eq.${number},all_values.cs.{${number}}),${SHOWN})`, order: "id.asc", limit: "200" })),
    safe("הצפנים", ciphersOf({ or: `(primary_number.eq.${number},skip_distance.eq.${number})` })),
    safe("ההודעות", query("channel_updates", { select: MESSAGE, status: "eq.live", page_only: "eq.false", group_source_intake_public: "eq.false", text: `like.*${number}*`, order: "created_at.asc", limit: "40" })),
  ]);
  const cards = listed.filter((card) => !offAxis(card)), messages = spoken.filter((row) => !workNote(row));
  const focus = revelationFocus2029(number, cards);
  stage("מוצא את הפוסטים והצפנים שהמחקר קרא להם בשם");
  const said = saidOf(focus);
  const [posts, coded, ...inside] = await Promise.all([safe("הפוסטים", postsOf(focus)), focus.codes.length ? safe("הצפנים", ciphersOf({ search_term: `in.(${focus.codes.map((code) => `"${code}"`).join(",")})` })) : [], ...said.map((one) => safe("הטקסט של הפוסטים", insideOf(one, number)))]);
  const all = new Map(posts.map((post) => [post.id, post]));
  inside.forEach((rows, i) => rows.forEach((post) => all.set(post.id, { ...post, said: [...(all.get(post.id)?.said || []), said[i]] })));
  const page = await found;
  return { ...buildRevelation2029({ number, cards, pictures, posts: cleanPosts([...all.values()]), ciphers: [...coded, ...numbered], messages, findings: page.rows }), missing: [...new Set(missing)], cursor: page.cursor };
}

/** מה כתוב בפוסט עצמו על המוקד: המשפטים כלשונם, בלי קיצור באמצע משפט ובלי ניסוח מחדש. */
export function revelationPassages2029(content, focus, limit = 4) {
  const says = [String(focus.number), ...focus.codes, ...dayNames(focus.hebrew), focus.day?.text].filter(Boolean);
  const rows = String(content || "").split(/\n+|<(?:br|\/p|\/h\d|\/li|\/div)[^>]*>/iu).flatMap((part) => stripHtml(part).split(/(?<=[.!?])\s+(?=[א-ת"״])/u)).map((row) => row.replace(/\s+/g, " ").trim()); // כל פסקה לבדה, לפני שהעיצוב מוסר
  return [...new Set(rows)].filter((row) => row.length > 12 && row.length <= 420 && says.some((one) => row.includes(one))).slice(0, limit);
}
export const readRevelationPost2029 = async (readRows, id, focus) => { const [row] = await readRows(query("posts", { select: "content", id: `eq.${id}`, or: `(${publicPostOnlyFilter()})`, limit: "1" })); return revelationPassages2029(row?.content, focus); };

/** תובנה אחת במרכז: מה כבר קיים באתר סביב המספרים, הביטויים והיום שלה. הכול נקרא מהרשומות עצמן, ורק קשרים שהוצעו במפורש מצטרפים בשמם. */
export async function readRevelationInsight2029(readRows, kase, { stage = () => {} } = {}) {
  const focus = insightFocus2029(kase), { numbers, codes } = focus, missing = [], safe = (name, path) => readRows(path).catch((error) => { if (error?.name === "AbortError") throw error; missing.push(name); return []; });
  const near = (kase.near || []).map((one) => one.id), ids = (kind) => near.filter((id) => id.startsWith(`${kind}-`)).map((id) => id.slice(kind.length + 1)), quoted = (list) => list.map((one) => `"${one}"`).join(",");
  const week = (days) => new Date(Date.parse(`${kase.event.iso}T12:00:00Z`) + days * 864e5).toISOString(), any = (parts) => `(${parts.filter(Boolean).join(",")})`;
  stage("מחפש מה כבר קיים סביב המספרים, הביטויים והיום של התובנה");
  const [cards, pictures, ciphers, messages, posts] = await Promise.all([
    safe("הנושאים", query("topic_cards_public", { select: "id,slug,title,subtitle,numbers,findings,image_ids,status,created_by,approved_at", status: "eq.approved", or: any([`numbers.cs.{${numbers.join(",")}}`, ids("topic").length && `slug.in.(${quoted(ids("topic"))})`]) })),
    safe("התיעודים", query("gallery_images", { select: PICTURE, published: "eq.1", min_tier: "eq.0", curator_hidden: "not.is.true", and: `(or${any([`primary_value.in.(${numbers.join(",")})`, ...numbers.map((n) => `all_values.cs.{${n}}`), ...codes.map((code) => like("name", code))])},${SHOWN})`, limit: "80" })),
    codes.length ? safe("הצפנים", ciphersOf({ search_term: `in.(${quoted(codes)})` })) : [],
    safe("ההודעות", query("channel_updates", { select: MESSAGE, status: "eq.live", page_only: "eq.false", group_source_intake_public: "eq.false", limit: "30", or: any([...numbers.map((n) => like("text", n)), ...codes.map((code) => like("text", code)), kase.event && `and(${like("text", focus.day.text)},created_at.gte.${week(-7)},created_at.lte.${week(7)})`]) })),
    safe("הפוסטים", query("posts", { select: POST, limit: "30", and: `(or(${[...numbers.map((n) => like("title", n)), ...codes.map((code) => like("title", code)), ids("post").length && `id.in.(${ids("post").join(",")})`].filter(Boolean).join(",")}),or(${publicPostOnlyFilter()}))` })),
  ]);
  return { ...buildRevelation2029({ insight: kase, cards, pictures, posts: cleanPosts(posts), ciphers, messages }), missing };
}

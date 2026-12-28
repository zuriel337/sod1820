// 337 · טופיק חי: אותו כרטיס טופיק, וכל מה שכבר קשור אליו דרך המספר, התמונות והעץ. קריאה ציבורית בלבד, בלי מאגר ובלי עותק.
// כלל הכניסה: תיעוד, ביטוי, פוסט, צופן או רמז קהילה נכנסים מעצמם ברגע שהם ציבוריים ונושאים את מספר הטופיק. עורך בוחר רק את הנבחרים, את הסדר ואת המילים.
// מה שלא אושר אינו נכנס: ממצאי מחקר שממתינים לבדיקה נספרים בלבד, וביטוי שהצומת שלו כבוי בעץ אינו מוצג.
import { buildTreasuryDocs2029, latestFirst2029, topicShortName2029, treasuryDay2029 } from "./realityTreasury2029.js";
import { methodLetters } from "../gematria.js";
import { phraseEvent2029, phraseKey2029 } from "./gematriaTime2029.js";
import { publicIdentity, SYSTEM_BYLINE } from "../publicIdentity.js";
import { publicPostHref } from "../publicPostUrls.js";
import { buildContributorAuthorCoverage, resolveContributorAuthorCredit } from "./contributorAuthorAttribution.js";
import { decodePublicEntities, publicMediaTitle } from "../presentation/contentTitle.js";

const IMAGE_FIELDS = "id,gallery_id,wp_gallery_id,image_url,thumb_url,ordering,published,min_tier,curator_hidden,occurred_at,created_at,date_derived:ocr_meta->>date_derived,name,description,primary_value,all_values,related_values,image_type,source,stream_at,ocr_text,tags,importance";
const CARD_FIELDS = "id,slug,title,subtitle,numbers,highlight_numbers,image_ids,findings,node_id,approved_at";
const METHODS_FIRST = ["רגיל", "מסתתר", "גדול", "משולש", "מילוי", "קדמי", "אתבש", "אלבם"];
const SAME_DAY_IMPORT = 6; // יום שבו נרשמו ביטויים רבים יחד הוא יום ייבוא, ולא תאריך של ממצא
const line = (value) => (typeof value === "string" ? value.trim() : "");
const letters = (value) => line(value).normalize("NFKD").replace(/[\u0591-\u05C7]/gu, "").replace(/[^\p{L}\d ]/gu, "").replace(/\s+/g, " ").trim();
// שם של אדם ברשומת הביטוי, דרך מפענח הזהות הציבורית: שם פרטי של בעל האתר או שם של המערכת אינו קרדיט. תיאור של ייבוא ("גלריית…", "וואטסאפ…") אינו קרדיט.
const person = (value) => { const name = line(value); return /^[\u0590-\u05EA"״'׳ -]{4,40}$/u.test(name) && name.split(/\s+/).length <= 4 && !/גלרי|ווא?טסאפ|מאגר|עדכון|תיעוד|אתר|סוד/u.test(name) && publicIdentity(name).author !== SYSTEM_BYLINE ? name : ""; };

/** הביטויים הציבוריים של המספר: כל ביטוי פעם אחת בכל שיטה, עם הקרדיט והפוסט שממנו נקלט כשהם רשומים */
export function topicPhrases2029(rows = [], { posts = [], offNodes = [] } = {}) {
  const off = new Set(offNodes), byWp = new Map(posts.map((post) => [String(post.wp_id), post])), days = new Map(), seen = new Set(), out = [];
  const day = (row) => line(row.computed_at).slice(0, 10);
  for (const row of rows) if (!seen.has(row.word_id)) { seen.add(row.word_id); days.set(day(row), (days.get(day(row)) || 0) + 1); }
  seen.clear();
  for (const row of rows) {
    const phrase = line(row.phrase), key = `${row.method}|${letters(phrase)}`;
    if (!phrase || off.has(row.node_id) || row.method_engine_verified === false || seen.has(key)) continue;
    seen.add(key);
    const post = byWp.get(/\bwp(\d+)\b/u.exec(line(row.source))?.[1]) || null;
    out.push({ id: row.word_id, phrase, method: row.method, value: Number(row.value), post, credit: person(row.vip_source) || person(row.source) || person(post?.author) || null, date: days.get(day(row)) > SAME_DAY_IMPORT ? "" : day(row) });
  }
  const rank = (method) => { const at = METHODS_FIRST.indexOf(method); return at < 0 ? METHODS_FIRST.length : at; };
  return out.sort((a, b) => rank(a.method) - rank(b.method) || b.date.localeCompare(a.date) || Number(Boolean(b.credit)) - Number(Boolean(a.credit)) || a.phrase.localeCompare(b.phrase, "he"));
}
export function topicPhraseGroups2029(phrases) {
  const groups = new Map();
  for (const one of phrases) groups.set(one.method, [...(groups.get(one.method) || []), one]);
  return [...groups].map(([method, items]) => ({ method, items }));
}

// "מאת עמיחי: …" כותב הממצא, כפי שנרשם בתיאור. קרדיט צילום או "באדיבות" הוא של התמונה, ולא של חוקר.
export const topicWrittenBy2029 = (doc) => person(/(?:^|[\n}\]])\s*מאת\s*:?\s*([\u0590-\u05EA"״'׳ -]{2,32}?)\s*(?=[:.,\n]|\s-|$)/u.exec(doc.description)?.[1]) || null;

/** מי שחתום על ממצא שמוצג בדף. שם בלבד, בלי ספירה: הספירה שייכת למקור הקנוני של חבילת הסטטיסטיקה. דף חוקר נפתח רק כשהקרדיט מזהה פרופיל ציבורי אחד. */
export function topicResearchers2029({ phrases = [], records = [], profiles = [] }) {
  const people = new Map();
  const add = (name, says) => {
    const { contributor } = profiles.length ? resolveContributorAuthorCredit(name, profiles) : {};
    const key = contributor?.id || name; // שני כתיבים של אותו פרופיל הם אדם אחד
    if (!people.has(key)) people.set(key, { name: contributor?.display_name || name, href: contributor ? buildContributorAuthorCoverage([{ credit: name }], profiles)[0].href : null, says });
  };
  for (const one of phrases) if (one.credit) add(one.credit, { phrase: one.phrase, value: one.value, method: one.method });
  for (const doc of records) { const name = topicWrittenBy2029(doc); if (name) add(name, { doc }); }
  return [...people.values()];
}

/** החדשים ביותר: כל מה שיש לו תאריך, מכל הסוגים, מהחדש לישן. תמונה לפי מועד התיעוד או ההוספה, ביטוי לפי יום הרישום, פוסט לפי הפרסום. */
export function topicNewest2029({ records = [], phrases = [], posts = [], hints = [], ciphers = [], findings = [] }) {
  const words = new Map(); // אותו ביטוי בכמה שיטות הוא חידוש אחד
  for (const one of phrases) if (one.date && !words.has(letters(one.phrase))) words.set(letters(one.phrase), { kind: "phrase", key: one.id, date: one.date, item: one });
  return [
    ...records.map((doc) => ({ kind: "record", key: doc.id, date: (doc.arrived || treasuryDay2029(doc)).slice(0, 10), item: doc })),
    ...words.values(),
    ...findings.map((one) => ({ kind: "finding", key: one.id, date: line(one.createdAt).slice(0, 10), item: one })),
    ...posts.map((post) => ({ kind: "post", key: String(post.wp_id), date: line(post.date).slice(0, 10), item: post })),
    ...hints.map((hint) => ({ kind: "hint", key: hint.id, date: line(hint.entered_at).slice(0, 10), item: hint })),
    ...ciphers.map((cipher) => ({ kind: "cipher", key: cipher.id, date: line(cipher.created_at).slice(0, 10), item: cipher })),
  ].filter((one) => one.date).sort((a, b) => b.date.localeCompare(a.date) || a.key.localeCompare(b.key));
}

/** פירוט האותיות של הביטוי הפותח, מהמנוע הקיים. מוצג רק כשהסכום שלו הוא בדיוק הערך הרשום. */
export function topicLetters2029({ phrase, method, value }) {
  const words = line(phrase).split(/\s+/u).filter(Boolean).map((word) => ({ word, letters: [...word].filter((c) => /\p{L}/u.test(c)), parts: methodLetters(method, word) }));
  const sum = words.flatMap(({ parts }) => (parts?.type === "diff" || parts?.type === "value" ? parts.segs : [])).reduce((total, { val }) => total + val, 0);
  return words.length && sum === value ? { between: words[0].parts.type === "diff", words: words.map(({ word, letters: signs, parts }) => ({ word, letters: signs, values: parts.segs.map(({ val }) => val) })) } : null;
}

/** הנבחרים, בסדר של העורך. מזהה של עותק מוביל לאותו תיעוד, וכל תיעוד מופיע פעם אחת. */
export function topicChosen2029(records, ids = []) {
  return [...new Set(ids.map((id) => records.find((doc) => doc.ids.includes(id))).filter(Boolean))];
}

/** תיעוד שלא נרשם לו יום: חודש ההעלאה לאתר, מתוך כתובת הקובץ. זה אינו תאריך התיעוד, ולכן הוא מוצג במילים האלה בלבד. */
export const topicUploaded2029 = (doc) => (doc.date.iso ? null : /\/uploads\/((?:19|20)\d{2})\/(0[1-9]|1[0-2])\//u.exec(doc.url || "")?.slice(1, 3) || null);

/** הנבחרים לפי מקומם בדף: פרק של האסנס, העת הזאת, או האוצר ההיסטורי. כל תיעוד במקום אחד בלבד, ונבחר שאינו בפרק נכנס לפי התאריך שלו. */
export function topicPlaces2029(chosen, chapters = [], isNow = () => false) {
  const used = new Set();
  const essence = chapters.map((chapter) => {
    const docs = (chapter.image_ids || []).map((id) => chosen.find((doc) => doc.ids.includes(id))).filter((doc) => doc && !used.has(doc) && used.add(doc));
    return { ...chapter, docs: [...new Set(docs)] };
  });
  const rest = chosen.filter((doc) => !used.has(doc)), current = (doc) => isNow(treasuryDay2029(doc) || (topicUploaded2029(doc) ? `${topicUploaded2029(doc).join("-")}-15` : ""));
  return { essence, now: rest.filter(current), history: rest.filter((doc) => !current(doc)) };
}

const rowsOf = ({ data, error }) => { if (error) throw error; return data || []; };

export async function loadTopicLive2029({ client, slug, extraIds = [], extraCiphers = [] }) {
  const card = rowsOf(await client.from("topic_cards_public").select(CARD_FIELDS).eq("slug", slug).eq("status", "approved").limit(1))[0];
  if (!card) return null;
  const root = (card.highlight_numbers || [])[0] ?? (card.numbers || [])[0] ?? null;
  const ids = [...new Set([...(card.image_ids || []), ...extraIds])], parts = {}, failed = [];
  const images = () => client.from("gallery_images").select(IMAGE_FIELDS).eq("published", 1).eq("min_tier", 0).not("curator_hidden", "is", true).or("image_url.not.is.null,source.eq.update"); // תיעוד עם תמונה, או תובנה של הזרם שהיא מילים בלבד
  const read = async (key, job, empty = []) => { try { parts[key] = await job(); } catch { parts[key] = empty; failed.push(key); } };
  await Promise.all([
    read("images", async () => {
      const [mine, byNumber] = await Promise.all([ids.length ? images().in("id", ids).then(rowsOf) : [], root == null ? [] : images().or(`primary_value.eq.${root},all_values.cs.{${root}},related_values.cs.{${root}}`).order("id").limit(1000).then(rowsOf)]);
      return [...new Map([...mine, ...byNumber].map((row) => [row.id, row])).values()];
    }),
    read("galleries", () => client.from("galleries").select("id,name,wp_gallery_id,anchor_number,anchor_numbers,gallery_type").limit(1000).then(rowsOf)),
    read("cards", () => client.from("topic_cards_public").select("slug,title,numbers,image_ids").limit(500).then(rowsOf)),
    read("words", () => (root == null ? [] : client.rpc("fn_number_lookup", { p_value: root, p_limit: 400 }).then(rowsOf))),
    read("posts", () => (root == null ? [] : client.rpc("posts_by_number_strict", { num: root, lim: 60 }).then(rowsOf))),
    read("hints", () => (root == null ? [] : client.rpc("community_tree_hints_by_number", { p_number: root }).then(rowsOf))),
    // ממצאים ממאגר המחקר: הקורא הציבורי הקיים, עם כללי הפרטיות והמקור שלו. נכנס רק מה שאושר; "טרם אומת" נשאר בעולם
    read("findings", async () => (root == null ? [] : (await (await import("./worldPublicFindingReader.js")).fetchWorldPublicFindingsPage({ client, value: root, pageSize: 50, numberMaterial: true })).rows.filter((one) => one.humanGateVerified))),
    read("ciphers", () => client.from("els_records").select("id,slug,title,search_term,author_name,created_at,primary_number,anchor_numbers").eq("status", "published")
      .or([root != null && `primary_number.eq.${root}`, root != null && `anchor_numbers.cs.{${root}}`, extraCiphers.length && `id.in.(${extraCiphers.join()})`].filter(Boolean).join()).limit(60).then(rowsOf)),
    read("profiles", () => client.from("contributors").select("id,slug,code,display_name,user_id,wa_names,active,locked,building,public_visibility:dossier_settings->>visibility").order("id").limit(1000).then(rowsOf)),
    read("tree", async () => {
      if (root == null) return [];
      const node = rowsOf(await client.from("nodes").select("id").eq("type", "number").eq("label", String(root)).eq("is_active", true).limit(1))[0];
      if (!node) return [];
      const edges = rowsOf(await client.from("edges").select("from_node,to_node,relation_type").or(`from_node.eq.${node.id},to_node.eq.${node.id}`).in("relation_type", ["equals", "cross", "contains", "related", "scale_x10"]).limit(400));
      const far = new Map(edges.map((edge) => [edge.from_node === node.id ? edge.to_node : edge.from_node, edge.relation_type]));
      const nodes = far.size ? rowsOf(await client.from("nodes").select("id,type,label,is_active").in("id", [...far.keys()]).limit(400)) : [];
      return nodes.map((one) => ({ id: one.id, type: one.type, label: one.label, active: one.is_active === true, relation: far.get(one.id) }));
    }),
  ]);
  // ביטוי שנקלט מפוסט מקבל את הפוסט ואת הכותב שלו; ביטוי שהצומת שלו כבוי בעץ נשאר בחוץ
  const wp = [...new Set([...parts.words.map((row) => Number(/\bwp(\d+)\b/u.exec(line(row.source))?.[1])), ...parts.posts.map((post) => Number(post.wp_id))].filter(Boolean))];
  const wordNodes = [...new Set(parts.words.map((row) => row.node_id).filter(Boolean))];
  // תאריך שנכתב בכותרת של עדכון חל על קבוצת תמונות, ולכן קוראים גם את הכותרות של אותן גלריות (בלי התמונות עצמן)
  const nameless = [...new Set(parts.images.filter((row) => !line(row.name)).map((row) => row.gallery_id).filter(Boolean))];
  await Promise.all([
    read("headings", () => (nameless.length ? client.from("gallery_images").select("id,gallery_id,ordering,name,occurred_at").in("gallery_id", nameless).eq("published", 1).eq("min_tier", 0).not("curator_hidden", "is", true).limit(1000).then(rowsOf) : [])),
    read("sources", () => (wp.length ? client.from("posts").select("wp_id,slug,title,author,date,source").in("wp_id", wp).limit(100).then(rowsOf) : [])),
    read("wordNodes", () => (wordNodes.length ? client.from("nodes").select("id,is_active").in("id", wordNodes).limit(400).then(rowsOf) : [])),
  ]);
  const full = new Set(parts.images.map((row) => row.id));
  const records = buildTreasuryDocs2029({ gals: parts.galleries, galleryExtras: parts.galleries, imgs: [...parts.images, ...parts.headings.filter((row) => !full.has(row.id))], extras: parts.images, ocr: parts.images.filter((row) => row.ocr_text), cards: parts.cards }).sort(latestFirst2029);
  const title = (post) => ({ ...post, title: decodePublicEntities(post.title), href: publicPostHref(post) });
  const phrases = topicPhrases2029(parts.words, { posts: parts.sources.map(title), offNodes: [...parts.wordNodes.filter((node) => node.is_active === false).map((node) => node.id)] });
  const off = new Set(parts.tree.filter((node) => !node.active).map((node) => letters(node.label)));
  return {
    card, root, records, unread: failed, phrases: phrases.filter((one) => !off.has(letters(one.phrase))), posts: parts.posts.map((post) => title({ ...post, ...parts.sources.find((one) => one.wp_id === post.wp_id), date: post.date })).sort((a, b) => line(b.date).localeCompare(line(a.date))),
    hints: parts.hints, findings: parts.findings, ciphers: parts.ciphers.map((one) => ({ ...one, near: !(one.primary_number === root || (one.anchor_numbers || []).includes(root)) })), profiles: parts.profiles,
    tree: parts.tree.filter((node) => node.active && node.type !== "system"),
    topics: parts.cards.filter((one) => one.slug !== slug && (one.numbers || []).includes(root)).map((one) => ({ slug: one.slug, title: topicShortName2029(one.title), numbers: one.numbers })),
  };
}

/** הקשר היסטורי: ביטויי הטופיק שמתייחסים לאירוע, רשומים במאגר או כתובים בכרטיס. כל ביטוי פעם אחת, עם התיעוד המוקדם שבו הוא כתוב. */
export function topicEvents2029({ phrases = [], bullets = [], records = [] }) {
  const written = bullets.map((text) => /^(.+?) = (\d+)(?: \((.+)\))?$/u.exec(text)).filter(Boolean).map(([, phrase, value, method]) => ({ phrase, value: Number(value), method: method || "רגיל" }));
  const all = [...phrases, ...written].filter((one, i, list) => phraseEvent2029(one.phrase) && list.findIndex((other) => phraseKey2029(other.phrase) === phraseKey2029(one.phrase)) === i);
  return all.map(({ phrase, value, method }) => ({ phrase, value, method, about: phraseEvent2029(phrase),
    doc: records.filter((doc) => doc.date?.iso && phraseKey2029(doc.description).includes(phraseKey2029(phrase))).sort((a, b) => a.date.iso.localeCompare(b.date.iso))[0] || null }));
}

export const topicRecordTitle2029 = (doc) => publicMediaTitle(doc.name) || line(doc.description).split("\n")[0].slice(0, 90) || "תמונה מהגלריה";

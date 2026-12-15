// The 6.12.2026 discovery of post 5107 ("עלה בידי — סוד ההיפוך" and the 776/1335 findings), as scenes for the Home's ticker and axis.
// Pure data, one place, no engine: every value below is a registered finding that was read from the canonical method tables before it was written into the post
// (the two stations of unit yamin-smol-2026-5787-1237-1158). Nothing is computed in the browser; a value shown here is a quote of the post, with its method named.
// The 612 <-> 216 date reading is NOT a ticker scene: it is the front card's orbit (a hint on a date, not a word value).
export const DISCOVERY_POST = Object.freeze({ id: 5107, slug: "sharshar-elections-redemption-hints-draft" });
export const DISCOVERY_UNIT = "yamin-smol-2026-5787-1237-1158";
export const FLIP_STATION = "yamin-smol-flip-612-216-20261206";
export const YANIV_STATION = "yamin-smol-yaniv-776-1335-20261206";

const HIDDEN = "מסתתר";
const REGULAR = "רגיל";

/** The ticker scenes, in reading order. `words` are the phrases of the scene; `join` is a second line that belongs to the SAME scene (never a separate event). */
export const DISCOVERY_SCENES = Object.freeze([
  Object.freeze({ id: "right-vs-left", station: YANIV_STATION, value: 776, headline: "הימין נגד השמאל", words: Object.freeze([{ text: "הימין נגד השמאל", value: 776, method: HIDDEN }]), credit: "גילוי של יניב לוי" }),
  Object.freeze({ id: "messiah-coming", station: YANIV_STATION, value: 776, headline: "ביאת המשיח", words: Object.freeze([{ text: "ביאת המשיח", value: 776, method: REGULAR }]), credit: "גילוי של יניב לוי" }),
  Object.freeze({ id: "darkness-light", station: YANIV_STATION, value: 776, headline: "חשך ואור", words: Object.freeze([{ text: "חשך ואור", value: 776, method: HIDDEN }]),
    join: Object.freeze({ lead: "החיבור, שני הביטויים בגימטריה רגילה:", words: Object.freeze([{ text: "חשך ואור", value: 541, method: REGULAR }, { text: "ישראל", value: 541, method: REGULAR }]) }), credit: "גילוי של יניב לוי" }),
  Object.freeze({ id: "year-havaya", station: YANIV_STATION, value: 776, headline: "שנת הוי״ה", words: Object.freeze([{ text: "שנת הוי״ה", value: 776, method: REGULAR }]), credit: "גילוי של יניב לוי" }),
  Object.freeze({ id: "jacob-esau", station: YANIV_STATION, value: 776, headline: "יעקב ועשו", words: Object.freeze([{ text: "יעקב ועשו", value: 776, method: HIDDEN }]), credit: "גילוי של יניב לוי" }),
  Object.freeze({ id: "right-vs-left-year", station: YANIV_STATION, value: 1335, headline: "הימין נגד השמאל תשפז", words: Object.freeze([{ text: "הימין נגד השמאל תשפז", value: 1335, method: REGULAR }]),
    hint: "דניאל י״ב 12: ״אשרי המחכה ויגיע לימים אלף שלוש מאות שלושים וחמישה.״", credit: "גילוי של יניב לוי" }),
]);

/** The date reading of the front card: 6.12 read as 612, and around the 1 as 216 (the value of גבורה). Said as what it is (a reading of a date); no system disclaimer on the public front (ZURIEL 7.12.2026). */
export const DISCOVERY_ORBIT = Object.freeze({ date: "6.12.2026", from: 612, to: 216, word: "גבורה", headline: "עלה בידי — סוד ההיפוך", station: FLIP_STATION,
  line: "איזנקוט הודיע לנשיא כי עלה בידו להרכיב ממשלה. התאריך 6.12 נקרא 612, ובהיפוך סביב ה־1 הוא 216, מניין גבורה." });

/** The axis ("העת הזאת"): what happened, what was found, what was added to the post. Reality time stays apart from knowledge time (temporalRole). */
/* Newest first (the current row leads; equal dates keep this order). */
export const DISCOVERY_AXIS = Object.freeze([
  Object.freeze({ id: "axis-published", temporalRole: "published", date: "2026-12-07", label: "נוסף לפוסט: הימין נגד השמאל = 776", unit: YANIV_STATION, current: true }),
  Object.freeze({ id: "axis-found", temporalRole: "discovered", date: "2026-12-07", label: "נמצא: 612 מול 216, מניין גבורה", unit: FLIP_STATION }),
  Object.freeze({ id: "axis-occurred", temporalRole: "occurred", date: "2026-12-06", label: "איזנקוט הודיע לנשיא כי עלה בידו להרכיב ממשלה", unit: null }),
]);

const FAMILY_SOURCE = "gallery_images:9013cfb2-55d0-4513-b971-f30902330f5e";

// A lens over the frame's admitted rows, never a second inventory or poller.
// Publication order is the reader's stream_at order. An event date is not an arrival.
export function discoveryScenes2029(site, posts = [], now = Date.now()) {
  const entries = [];
  const seen = new Set();
  const published = row => row?.sourceKind === "post" && row.publicState === "published_source_representation"
    && row.id === row.sourceRef?.replace("posts:", "post:") && /^\/post\/[^/?#]+/.test(row.postHref || "")
    && Date.parse(row.sourcePublishedAt) <= now;
  const sources = [...posts, ...(site?.datedPosts || [])].filter(published);
  const serbia = sources.find(p => p.sourceRef === "posts:5164" && p.postHref.includes("serbia-factory-explosion-baric-ezekiel"));
  for (const item of site?.discoveryItems || []) {
    if (item?.publicState !== "published_gallery_update" || item.sourceKind !== "gallery_update" ||
        !item.mediaHref || !item.href?.startsWith("/world?view=gallery&") ||
        !item.streamAddedAt || !(Date.parse(item.streamAddedAt) <= now) ||
        seen.has(item.sourceRef) || !item.label) continue;
    seen.add(item.sourceRef);
    const numbers = [...new Set([item.primaryValue, ...(item.relatedValues || [])].filter(n => Number.isSafeInteger(n) && n > 0))];
    const family = item.sourceRef === FAMILY_SOURCE && item.primaryValue === 16 && [16,160,1600].every(n => numbers.includes(n));
    entries.push({id:item.sourceRef, headline:item.label, value:item.primaryValue || numbers[0], numbers,
      mediaHref:item.mediaHref, href:item.href, at:item.streamAddedAt, family, story:family ? serbia?.postHref : null});
  }
  // Keep the distinct dated readings and station links even outside the recent gallery window.
  for (const post of sources) {
    if (seen.has(post.sourceRef) || post.sourceRef === "posts:5107" || post.sourceRef === serbia?.sourceRef) continue;
    if (!post.tags?.some(tag => ["מפת המציאות","קוד המציאות","העת הזאת"].includes(tag))) continue;
    const numbers = post.tags.filter(tag => /^[1-9]\d{0,5}$/.test(tag)).map(Number);
    if (!numbers.length || !post.label) continue;
    seen.add(post.sourceRef);
    entries.push({id:post.sourceRef, headline:post.label, href:post.href || post.postHref, at:post.sourceUpdate?.at || post.sourcePublishedAt,
      numbers:[...new Set(numbers)], value:numbers[0], code:post.tags.includes("קוד המציאות")});
  }
  return entries.sort((a,b) => Date.parse(b.at) - Date.parse(a.at));
}

// The strip starts at publication or a certified addition, never at an ordinary edit.
export function weeklyUpdates2029(items, hrefFor, now = Date.now()) {
  const rows = new Map();
  for (const item of items) {
    if (!item?.id || !item.label || !item.sourceRef) continue;
    const post = item.sourceKind === "post";
    const gallery = item.sourceKind === "gallery_update";
    const finding = item.kind === "finding" && item.humanGateVerified === true && item.status === "canonical";
    const state = {post:"published_source_representation", gallery_update:"published_gallery_update",
      public_cipher:"published_cipher", channel_update:"published_channel_update",
      community_thread:"published_community_thread", group_message:"group_source_message_unverified"}[item.sourceKind]
      || (item.kind === "convergence" && "approved_public_projection") || (finding && "authorized_research_projection");
    if (!state || item.publicState !== state) continue;
    const stamp = post ? item.sourceUpdate?.at || item.sourcePublishedAt : gallery ? item.streamAddedAt : item.at;
    const at = Date.parse(stamp);
    const expires = Math.min(at + 168 * 3600000, item.expiresAt ? Date.parse(item.expiresAt) : Infinity);
    if (!(at <= now && expires > now) || (post && !(Date.parse(item.sourcePublishedAt) <= now))) continue;
    const href = finding ? item.href : hrefFor(item);
    if (!/^\/[^/\\]/.test(href || "")) continue;
    const prior = rows.get(item.sourceRef);
    if (prior && prior.at >= at) continue;
    const source = item.sourceGroupLabel || (item.tags?.includes("קוד המציאות") ? "קוד המציאות" :
      item.tags?.includes("העת הזאת") ? "העת הזאת" : item.sourceLabel || "העולם");
    rows.set(item.sourceRef, {id:item.sourceRef, source, headline:item.label, href, at, expires,
      value:item.primaryValue || item.value});
  }
  return [...rows.values()].sort((a,b) => b.at-a.at);
}


// A translation belongs to an exact approved message. Editing it invalidates the translation.
const buildCopy = new Map([
  ["כאן נבנית מערכת חדשה לחקר הצופן התנ״כי", ["matrix","We’re building a new system to explore the Bible Code."]],
  ["אתם עוד לא רואים הכול, אבל מתחת לפני השטח מתרחשת כאן בנייה מסיבית", ["crane","Major construction is underway behind the scenes."]],
  ["לבנות את מערכת הצופן התנ״כי המתקדמת בעולם", ["matrix","Our vision is to build the world’s most advanced Bible Code system."]],
  ["בינה מלאכותית תסייע לזהות קשרים בין פסוקים", ["ai","AI will help identify connections between verses."]],
  ["נבחר מילה ונראה איך האותיות מתחברות במטריצה", ["matrix","Pick a word and see the letters connect in the matrix."]],
  ["הירשמו לעדכונים, הרבה הפתעות בדרך!", ["invite","Sign up for updates. Lots of surprises ahead!"]]
]);
export function tickerCopy2029(scene, english) {
  const copy = scene.id?.startsWith("channel:") && buildCopy.get(scene.headline);
  if (copy) return { art:copy[0], text:english ? copy[1] : scene.headline, lang:english ? "en" : "he" };
  if (scene.id === FAMILY_SOURCE) return {art:null, text:english ? "16, 160 and 1,600 in the Reality Stream" : "סוד הזוג והבבואה", lang:english ? "en" : "he"};
  return {art:null, text:scene.headline, lang:"auto"};
}

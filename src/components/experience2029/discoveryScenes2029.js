import { publicPostUnitHref } from "../../lib/publicPostUrls.js";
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
  const sources = [...posts,...(site?.haet?.updates || [])].filter(published);
  for(const item of site?.haet?.rows || []){
    if (!item.id || seen.has(item.id) || !item.headline || !(Date.parse(item.at)<=now)
      || item.expires!=null && !(Date.parse(item.expires)>now)
      || !item.notice && !item.href) continue;
    seen.add(item.id);
    entries.push(item);
  }
  for(const item of posts){
    if(item.sourceKind!=="group_message" || item.publicState!=="group_source_message_unverified"
      || !item.label?.includes("העת הזאת") || !item.href?.startsWith("/world#group-source-")
      || seen.has(item.sourceRef) || !(Date.parse(item.at)<=now)) continue;
    seen.add(item.sourceRef);
    entries.push({id:item.sourceRef,headline:item.label,href:item.href,at:item.at,numbers:[],credit:item.creator,context:item.stateLabel});
  }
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
      href:item.href, at:item.streamAddedAt, family, story:family ? serbia?.postHref : null});
  }
  // Keep the distinct dated readings and station links even outside the recent gallery window.
  for (const post of sources) {
    if (seen.has(post.sourceRef) || post.sourceRef === "posts:5107" && entries.some(r=>r.id.startsWith(post.sourceRef+":")) || post.sourceRef === serbia?.sourceRef) continue;
    if (!post.tags?.some(tag => ["מפת המציאות","קוד המציאות","העת הזאת"].includes(tag))) continue;
    const numbers = post.tags.filter(tag => /^[1-9]\d{0,5}$/.test(tag)).map(Number);
    if (!post.label) continue;
    seen.add(post.sourceRef);
    entries.push({id:post.sourceRef, headline:post.label, credit:post.creator, href:post.href || post.postHref, at:post.sourceUpdate?.at || post.sourcePublishedAt,
      numbers:[...new Set(numbers)], value:numbers[0], code:post.tags.includes("קוד המציאות")});
  }
  const election=sources.find(p=>p.sourceRef==="posts:5107" && p.postHref===publicPostUnitHref(DISCOVERY_POST,DISCOVERY_UNIT)?.split("?")[0]);
  if(election) for(const scene of DISCOVERY_SCENES) {
    const href=publicPostUnitHref(election.postHref,scene.station);
    if(!entries.some(r=>r.href===href && r.words?.[0]?.text===scene.words[0].text && r.value===scene.value))
      entries.push({...scene,href,at:election.sourcePublishedAt,numbers:[scene.value],source:election.label});
  }
  return entries.sort((a,b) => (b.priority??50)-(a.priority??50) || Date.parse(b.at) - Date.parse(a.at));
}

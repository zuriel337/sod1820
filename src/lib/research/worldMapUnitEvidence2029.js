import { sourceContainsFindingExpression } from "./zviFindingEvidence.js";
import { publicPostHref } from "../publicPostUrls.js";

const salt = ["d2222d88-26d0-41cc-9c88-05b3a222ac2e", "מלח", "רגיל", "ragil", 78];
// Exact public source occurrences already admitted by mapUnitCatalog. Each
// tuple points to a stored expression and only the stated method column.
const units = {
  "yamin-smol-2026-5787-1237-1158": { credit: "יניב לוי", phrase: "פריצה של השמאל", claims: [
    ["b3fff8e8-2c77-45dc-ad1e-7b72eb352298", "ימין ושמאול תפרצי", "מילוי", "miluy", 2026],
    ["d057b2cf-c50b-4f4c-9e22-f3ff90ec008b", "תפרצי בתשפז", "ריבוע", "ribua", 5787],
  ] },
  "knesset-sworn-1234-1011": { phrase: "יום השבעת הכנסת ה־26", pending: { expression: "משיח י-הוה", value: 1437 }, claims: [
    ["dc04a278-a46e-4b9f-b297-2cb0043079a9", "ממשלת משיח בן דוד", "רגיל", "ragil", 1234],
    ["198e080a-e493-4a74-9aac-54d5ffacd9a0", "התגלות השכינה", "רגיל", "ragil", 1234],
  ] },
  "netanyahu-77-mazal": { phrase: "פרשת בראשית", claims: [
    ["3df0834d-1351-4da6-9589-111db98a9c79", "מזל", "רגיל", "ragil", 77],
  ] },
  "sharshar-shoes-66": { phrase: "יש לי שישים ושש זוגות", claims: [
    ["b7534c3c-1a95-4f9f-bd3f-94a7dc7fde75", "בן דוד", "רגיל", "ragil", 66],
  ] },
  "bennett-salt-covenant-unity-20261119": { phrase: "ברית מלח", claims: [salt] },
  "bennett-israel-78": { phrase: "שנות עצמאות", claims: [salt] },
  "election-turnout-777-news-signal": { sources: [
    ["https://www.timesofisrael.com/liveblog_entry/near-final-election-turnout-at-77-7-highest-since-1999/", "הדיווח בזמן אמת · 77.7%"],
    ["https://www.timesofisrael.com/liveblog_entry/central-elections-committee-publishes-final-election-results-knesset-to-be-sworn-in-nov-10/", "פרסום התוצאות הסופיות · 77.9%"],
  ] },
  "bennett-dead-sea-sequence": { sources: [
    ["/post/yam-hamelach-tiferet-geula", "הפוסט על ים המלח ותפארת"],
    ["https://www.mako.co.il/news-politics/2026_q3/Article-af2d728ffded0a1027.htm", "הסרטון והתיעוד ב־N12"],
    ["https://www.timesofisrael.com/man-arrested-for-throwing-salt-shakers-at-bennett-during-campaign-stop-in-bnei-brak/", "דיווח Times of Israel על האירוע"],
  ] },
};

export function mapUnitEvidenceInput(key, section) {
  const evidence = Object.hasOwn(units, key) && units[key];
  if (!evidence || section?.localName !== "section") return null;
  return evidenceInput(evidence, section.textContent, section);
}

function evidenceInput(evidence, text, section) {
  const sourceText = text.replace(/\s+/gu, " ");
  const mentions = phrase => phrase && (sourceContainsFindingExpression(sourceText, phrase)
    || [...(section.querySelectorAll?.("[data-gem]") || [])].some(node => node.dataset.gem === phrase
      && node.textContent.trim() === phrase && !node.closest("[hidden],[aria-hidden='true']")));
  const credit = evidence.credit && sourceText.includes(evidence.creditWitness || `מאת: ${evidence.credit}`) ? evidence.credit : null;
  if (evidence.credit && !credit) return null;
  const claims = (evidence.claims || []).filter(([, expression, , , value]) => mentions(expression) && mentions(String(value)));
  const sources = evidence.sources ? new Set([...section.querySelectorAll("a[href]")].map(link => link.getAttribute("href"))) : null;
  const pending = evidence.pending && mentions(evidence.pending.expression) && mentions(String(evidence.pending.value))
    ? evidence.pending : null;
  return { credit, claims, phrase: mentions(evidence.phrase) ? evidence.phrase : null,
    pending, sources: (evidence.sources || []).filter(([href]) => sources.has(href)) };
}

const regular = (id, expression, value) => [id, expression, "רגיל", "ragil", value];
const mashiach = "534f0035-0617-4036-9a57-f58692b3164e";
const mafteach = "589ecc76-8930-4529-bb9c-ed9d33830a51";
const toratHaremez = "d80a6754-6491-40ee-b0c5-cdd76bac4f57";
const key611 = [regular(mafteach, "מפתח לגן", 611), regular("20e03df2-8f40-41c1-ab91-a06a1e991f53", "תורה", 611)];
const key1258 = [[mafteach, "מפתח לגן", "מילוי", "miluy", 1258], regular(toratHaremez, "תורת הרמז", 1258)];
const key3148 = [[toratHaremez, "תורת הרמז", "מילוי דמילוי", "miluy_demiluy", 3148],
  ["c38edc6e-86e4-4af1-9818-4555dc33d934", "הישועה תתגלה", "מילוי דמילוי", "miluy_demiluy", 3148]];
const reviewed = {
  5112: [
    { region: "flight-1073", evidenceRegion: "visual-363", label: "מספר הטיסה · 1073", related: ["visual-363", "פסוק וחישובים בחלק הקודם"],
      claims: [regular("27c835c7-4d1d-496b-a3c3-f4ed46c4c12a", "ולמות לא נתנני", 1073)],
      pending: { expression: "אשר בשמים ממעל", value: 1073 } },
    { region: "visual-363", label: "הצילום ליד המטוס · 363", claims: [regular("9bc7ffdf-ee82-4014-90e6-f5a5889d8167", "המשיח", 363)] },
    { region: "october-718", label: "ציר 718", credit: "סלי עלמה מור", creditWitness: "רמז מאת סלי עלמה מור",
      claims: [regular("54321d8f-08b0-4e7c-aba8-3d9aa9761071", "שביעי באוקטובר", 718)] },
    { region: "trust-axis", label: "ציר הביטחון · 75, 750 ו־7500", claims: [regular("2e8b185e-bf33-4c6a-aca7-c87e37c8b393", "בטחון", 75),
      regular("52c24b0c-3e42-4ca9-8e36-ad9ef924dcbc", "הנה עין יהוה אל יראיו למיחלים לחסדו", 750)] },
    { region: "smit-machchhar", label: "קפטן סמיט מאצ׳הר", claims: [regular("bc5a897b-4086-4e2e-9717-2e5791d8b479", "מאצ׳הר", 336)],
      pending: { expression: "סמיט מאצ׳הר", value: 455 } },
  ],
  5018: [
    { key: "bereshit-86", label: "בראשית באנגלית · 86", mark: "Bereshit", witness: "באנגלית מחשבים בפשטות:", phrase: "Bereshit = 86" },
    { key: "mafteach-lagan", label: "מפתח לגן · 611, 1258 ו־3148", mark: "מפתח לגן", witness: "ישר מהמחשבון:",
      claims: [...key611, ...key1258, ...key3148] },
    { key: "olam-hafuch-878", label: "עולם הפוך ראיתי · 878", mark: "עולם הפוך ראיתי", witness: "«עולם הפוך ראיתי» = 878", claims: [
      regular("4a56171b-881f-4d91-b5ed-25ceb711b621", "עולם הפוך ראיתי", 878), [mashiach, "משיח", "מילוי", "miluy", 878],
    ] },
  ],
  // Related source only. The post's existing taxonomy does not include Map of Reality.
  5078: [
    { key: "mafteach-source-611", label: "תורת הרמז · החישוב 611", mark: "מפתח לגן", witness: "611 = מפתח לגן = תורה", claims: key611 },
    { key: "mafteach-source-1258", label: "תורת הרמז · החישוב 1258", mark: "מפתח לגן", witness: "1258 = מילוי(מפתח לגן) = תורת הרמז", claims: key1258 },
    { key: "mafteach-source-3148", label: "תורת הרמז · החישוב 3148", mark: "תורת הרמז", witness: "3148 = מילוי-דמילוי(תורת הרמז) = מילוי-דמילוי(הישועה תתגלה)", claims: key3148 },
  ],
  5084: [{ key: "birkat-outer-inner", label: "ברכת כהנים · מעטפת 1820 ופנים 898", passage: true,
    related: ["birkat-panim", "פנים חדשות · 898"], evidenceAtRelated: true,
    claims: [regular("f78fc374-31a9-492c-b1fc-820d49c460ea", "פנים חדשות", 898)] }],
  5003: [{ key: "matrix-506", label: "משוואת הגאולה של 506", mark: "כבוד יהוה יתגלה", witness: "כבוד יהוה יתגלה = 506 (רגיל) · אני גואלך = 506 (מילוי בלבד)",
    claims: [regular("1794418b-c15c-41db-890c-5d586de016b8", "כבוד יהוה יתגלה", 506)], pending: { expression: "אני גואלך", method: "מילוי בלבד", value: 506 } }],
  5004: [{ key: "squid-456", label: "משחקי הדיונון · פרצוף 456", mark: "פרצוף", witness: "💎 גאולה = 45 (רגיל) · 56 (מסתתר) · פרצוף = 456",
    claims: [regular("c7da8959-5b85-44ce-bbf7-85b53fb1e1fa", "פרצוף", 456)] }],
  92: [{ key: "day-358", label: "צירי היום והשעה · 358 ו־18:20", passage: true, related: ["hour-1820", "הקטע על 1820"], claims: [regular(mashiach, "משיח", 358)] }],
};

export const reviewedMapPostIds = Object.keys(reviewed).map(Number).filter(id => id !== 5078);

// Resolve the same presentation anchors the authoritative Post reader creates.
// This is a read-time projection. No source_ref, finding, or graph edge is written.
export async function reviewedMapUnits(post, doc) {
  const specs = reviewed[post.id];
  if (!specs) return [];
  const { post2029ReadingInternals: reader, collectPostLegacyOccurrences2029 } = await import("./post2029ReadingProjection.js");
  if (post.id === 5112) {
    const projected = new DOMParser().parseFromString(reader.markFz1073RegionHeadings(post.content), "text/html");
    const headings = [...projected.querySelectorAll("[data-source-heading='true']")];
    const captain = reader.buildFz1073Experience(post).connections.find(connection => connection.id === "topic-india-source");
    const regions = new Map(reader.FZ1073_REGIONS.flatMap(({ id, heading }) => {
      const match = headings.filter(node => node.textContent.trim() === heading);
      if (match.length !== 1) return [];
      const next = headings[headings.indexOf(match[0]) + 1];
      const range = projected.createRange();
      range.setStartBefore(match[0]);
      if (next) range.setEndBefore(next);
      else range.setEnd(projected.body, projected.body.childNodes.length);
      return [[id, range.cloneContents()]];
    }));
    return specs.flatMap(spec => {
      const body = regions.get(spec.evidenceRegion || spec.region);
      const key = `source-region-${spec.region}`;
      if (!regions.has(spec.region) || !body) return [];
      const proof = evidenceInput(spec, body.textContent, body);
      if (!proof) return [];
      if (spec.related && regions.has(spec.related[0])) proof.sources.push([publicPostHref(post, { hash: `source-region-${spec.related[0]}` }), spec.related[1]]);
      if (spec.region === "smit-machchhar" && captain?.href) proof.sources.push([captain.href, captain.label]);
      const evidenceLocator = spec.evidenceRegion ? `source-region-${spec.evidenceRegion}` : null;
      return [{ key, sourceLocator: key, label: spec.label, href: publicPostHref(post, { hash: key }), evidenceInput: proof,
        evidenceLocator, evidenceHref: evidenceLocator && publicPostHref(post, { hash: evidenceLocator }), companionReading: true }];
    });
  }

  const root = doc.createElement("div");
  root.innerHTML = reader.markLegacyEqualityLines(post.content);
  const occurrences = await collectPostLegacyOccurrences2029(post, root);
  const byId = new Map([...root.querySelectorAll("[id]")].map(node => [node.id, node]));
  const passages = new Map([...root.querySelectorAll("[data-post-reviewed-passage]")].map(node => [node.dataset.postReviewedPassage, node]));
  return specs.flatMap(spec => {
    const candidates = spec.passage ? [passages.get(spec.key)].filter(Boolean)
      : occurrences.filter(item => item.expression === spec.mark && item.locator)
        .map(item => byId.get(item.locator.slice(1))).filter(node =>
          node?.closest("p,li,td,figcaption,div")?.textContent.replace(/\s+/gu, " ").trim().startsWith(spec.witness));
    if (candidates.length !== 1) return [];
    const target = candidates[0];
    const block = spec.passage ? target : target.closest("p,li,td,figcaption,div");
    const related = spec.related && passages.get(spec.related[0]);
    if (spec.evidenceAtRelated && !related) return [];
    const evidenceTarget = spec.evidenceAtRelated ? related : block;
    const proof = evidenceInput(spec, evidenceTarget.textContent, evidenceTarget);
    if (related) proof.sources.push([publicPostHref(post, { hash: related.id }), spec.related[1]]);
    const evidenceLocator = spec.evidenceAtRelated ? related.id : null;
    return [{ key: spec.key, sourceLocator: target.id, label: spec.label, href: publicPostHref(post, { hash: target.id }),
      evidenceLocator, evidenceHref: evidenceLocator && publicPostHref(post, { hash: evidenceLocator }), evidenceInput: proof, companionReading: true }];
  });
}

export async function readMapUnitEvidence(client, rows, signal) {
  const ids = [...new Set(rows.flatMap(row => row.evidenceInput?.claims.map(([id]) => id) || []))];
  const result = ids.length ? await client.from("gematria_words")
    .select("id,phrase,ragil,miluy,ribua,miluy_demiluy,is_verified,is_published,is_encrypted")
    .in("id", ids).eq("is_verified", true).eq("is_published", true)
    .or("is_encrypted.is.null,is_encrypted.eq.false").abortSignal(signal) : null;
  const stored = new Map((result?.error ? [] : result?.data || []).map(row => [row.id, row]));
  return rows.map(({ evidenceInput, ...row }) => {
    if (!evidenceInput) return row;
    const calculations = evidenceInput.claims.flatMap(([id, expression, method, column, value]) => {
      const existing = stored.get(id);
      return existing?.phrase === expression && existing[column] === value
        && existing.is_verified === true && existing.is_published === true && existing.is_encrypted !== true
        ? [{ id, expression, method, value }] : [];
    });
    const { credit, phrase, pending, sources } = evidenceInput;
    if (!calculations.length && !phrase && !pending && !sources?.length) return row;
    return { ...row, evidence: { credit, phrase, pending, calculations, sources } };
  });
}

import { sourceContainsFindingExpression } from "./zviFindingEvidence.js";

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
  const sourceText = section.textContent.replace(/\s+/gu, " ");
  const mentions = phrase => phrase && sourceContainsFindingExpression(sourceText, phrase);
  const credit = evidence.credit && sourceText.includes(`מאת: ${evidence.credit}`) ? evidence.credit : null;
  if (evidence.credit && !credit) return null;
  const claims = (evidence.claims || []).filter(([, expression, , , value]) => mentions(expression) && mentions(String(value)));
  const sources = evidence.sources ? new Set([...section.querySelectorAll("a[href]")].map(link => link.getAttribute("href"))) : null;
  const pending = evidence.pending && mentions(evidence.pending.expression) && mentions(String(evidence.pending.value))
    ? evidence.pending : null;
  return { credit, claims, phrase: mentions(evidence.phrase) ? evidence.phrase : null,
    pending, sources: (evidence.sources || []).filter(([href]) => sources.has(href)) };
}

export async function readMapUnitEvidence(client, rows, signal) {
  const ids = [...new Set(rows.flatMap(row => row.evidenceInput?.claims.map(([id]) => id) || []))];
  const result = ids.length ? await client.from("gematria_words")
    .select("id,phrase,ragil,miluy,ribua,is_verified,is_published,is_encrypted")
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

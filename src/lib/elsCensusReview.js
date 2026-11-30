import { cipherPublicationTier } from "./elsSavedMatrix.js";

export const cipherCensusDecisions = {
  private: "פרטי",
  page: "ציבורי בדף החוקר",
  library: "בספרייה המרכזית",
  hidden: "מוסתר מתצוגה ציבורית",
  review: "מועמד לבדיקה נוספת",
};

export const cipherCensusStates = {
  library: "בספרייה המרכזית", page: "בדף החוקר", pending: "ממתין לאישור",
  hidden: "מוסתר מתצוגה ציבורית", draft: "טיוטה פרטית", private: "פרטי",
};

export const cipherAuditLabels = {
  recorded: "ציר שמור אומת", recovered: "ציר שוחזר ואומת", ambiguous: "כמה מופעים אפשריים",
  identity_conflict: "סתירה בזהות הקורפוס או המונח", missing_identity: "חסרים שדות זיהוי",
  mismatch: "הציר השמור סותר את הקורפוס", no_occurrence: "אין מופע בדילוג השמור",
};

export function projectCipherApproval(rows, measuredAt = null) {
  const repairs = [], unresolved = [];
  for (const row of rows) {
    const state = row.audit?.anchor?.state;
    if (!state) continue;
    const record = { id: row.id, title: row.title || row.search_term, state, visibility: row.visibility };
    const repair = row.audit.patch;
    if (repair?.id === row.id) {
      const changes = Object.fromEntries(["corpus_id", "term_norm", "start_index", "direction"]
        .filter(key => Object.hasOwn(repair, key)).map(key => [key, { before: row[key], after: repair[key] }]));
      if (Object.keys(changes).length) repairs.push({ ...record, source: row.audit.anchor.evidence, changes });
    } else if (!["recorded", "recovered"].includes(state)) {
      unresolved.push({ ...record, possibilities: row.audit.anchor.selections ?? null });
    }
  }
  return { purpose: "בקשת אישור לעיון", measured_at: measuredAt, repairs, unresolved };
}

export const censusFields = "id,slug,title,search_term,scope,skip_distance,direction,start_index,corpus_id,term_norm,created_at,source,status,visibility,self_published,home_hidden,importance,owner_user_id,primary_number,anchor_numbers,image_url,positions,engine_detail";
const PAGE_SIZE = 100;

export async function loadCipherCensus(client, principal, signal) {
  if (!principal) throw new Error("אימות המנהל חסר");
  const rows = [];
  // Keyset pagination keeps moving forward if a row before this page disappears.
  let cursor = null;
  do {
    const { data: session } = await client.auth.getSession();
    if (signal.aborted || session?.session?.user?.id !== principal) throw new Error("חשבון המנהל השתנה");
    let query = client.from("els_records").select(censusFields).order("id").limit(PAGE_SIZE);
    if (cursor) query = query.gt("id", cursor);
    const { data, error } = await query.abortSignal(signal);
    if (error) throw error;
    rows.push(...data);
    cursor = data.length === PAGE_SIZE ? data.at(-1).id : null;
  } while (cursor);
  return rows;
}

export function censusState(row) {
  const tier = cipherPublicationTier(row);
  if (tier !== "private") return tier === "requested" ? "pending" : tier;
  if (row.status === "hidden") return "hidden";
  return row.status === "draft" ? "draft" : "private";
}

export function censusQuality(row) {
  const quality = row.positions?.quality ?? row.engine_detail?.ranking?.quality ?? row.audit?.quality;
  return {
    score: Number.isFinite(quality?.score) ? quality.score : null,
    rarity: Number.isFinite(quality?.rarity) ? quality.rarity : null,
    importance: Number.isFinite(row.importance) ? row.importance : null,
  };
}

const displayOrder = new Intl.Collator("he");
function qualityInBand(number, band) {
  if (!band) return true;
  if (band === "missing") return number == null;
  return number != null && number >= Number(band);
}

function auditMatches(row, filter) {
  const audit = row.audit;
  if (!filter) return true;
  if (filter === "finding_conflict") return Array.isArray(audit?.findings) && audit.findings.some(item => item.state === "mismatch");
  if (filter === "geometry_conflict") return audit?.geometry === "conflict";
  return (audit?.anchor?.state || "unavailable") === filter;
}

export function filterCipherCensus(rows, {
  query = "", state = "", source = "", audit = "", sort = "newest", quality = "", rarity = "",
  from = "", to = "", anchor = "", duplicate = "",
} = {}) {
  const term = query.trim().toLocaleLowerCase("he");
  const wantedAnchor = /^\d+$/.test(anchor.trim()) ? Number(anchor) : null;
  const fromTime = from ? Date.parse(from + "T00:00:00Z") : null;
  const toTime = to ? Date.parse(to + "T00:00:00Z") + 86400000 : null;
  const timestamp = row => Date.parse(row.created_at) || 0;
  const filtered = rows.filter(row => {
    const values = censusQuality(row);
    return (!term || [row.title, row.search_term, row.slug].some(field => field?.toLocaleLowerCase("he")?.includes(term)))
      && (!state || censusState(row) === state) && (!source || row.source === source) && auditMatches(row, audit)
      && qualityInBand(values.score, quality) && qualityInBand(values.rarity, rarity)
      && (fromTime == null || timestamp(row) >= fromTime) && (toTime == null || timestamp(row) < toTime)
      && (!anchor.trim() || wantedAnchor != null && [row.primary_number, ...(row.anchor_numbers || [])].includes(wantedAnchor))
      && (!duplicate || (duplicate === "exact" ? row.audit?.duplicate
        : duplicate === "possible" ? row.audit?.possibleDuplicate
        : row.audit && !row.audit.duplicate && !row.audit.possibleDuplicate));
  });
  const date = (a, b) => timestamp(b) - timestamp(a);
  return filtered.sort((a, b) => {
    const byValue = ["quality", "rarity"].includes(sort) ? (censusQuality(b)[sort === "quality" ? "score" : "rarity"] ?? -Infinity)
      - (censusQuality(a)[sort === "quality" ? "score" : "rarity"] ?? -Infinity) : 0;
    return byValue || (sort === "oldest" ? date(b, a) : date(a, b)) ||
      displayOrder.compare(a.title || "", b.title || "") || a.id.localeCompare(b.id);
  });
}

export function previewCipherWithholding(row, decision) {
  return decision === "hidden" ? { ...row, status: "hidden", self_published: false } : row;
}

export function censusDecisionRequirement(row, decision) {
  if (decision === "review") return "review";
  if (decision === "private") return row.visibility === "public" ? "owner_privacy_confirmation" : "already_private";
  if (decision === "page")
    return row.visibility === "public" && row.self_published ? "library_moderation_if_needed" : "owner_publication";
  if (decision === "library")
    return row.visibility === "public" ? "admin_library_review" : "owner_publication_then_admin";
  return row.visibility === "public" ? "admin_public_withholding" : "already_withheld";
}

export function projectCensusDecisions(rows, decisions) {
  return rows.filter(row => Object.hasOwn(cipherCensusDecisions, decisions[row.id])).map(row => ({
    id: row.id,
    decision: decisions[row.id],
    required_review: censusDecisionRequirement(row, decisions[row.id]),
    expected: {
      status: row.status, visibility: row.visibility, self_published: row.self_published,
      owner_user_id: row.owner_user_id ?? undefined, has_owner: row.has_owner ?? Boolean(row.owner_user_id),
    },
  }));
}

export function validateCensusDecisions(bundle, rows) {
  if (bundle?.version !== 1 || !Array.isArray(bundle.decisions)) throw new Error("קובץ ההחלטות אינו תקין");
  const current = new Map(rows.map(row => [row.id, row]));
  const decisions = {};
  for (const item of bundle.decisions) {
    if (!item || !Object.hasOwn(cipherCensusDecisions, item.decision) || !current.has(item.id) || Object.hasOwn(decisions, item.id))
      throw new Error("יש החלטה כפולה או רשומה שאינה במפקד");
    const [fresh] = projectCensusDecisions([current.get(item.id)], { [item.id]: item.decision });
    if (!item.expected || Object.keys(fresh.expected).some(key =>
      (key !== "owner_user_id" || item.expected.owner_user_id !== undefined) && fresh.expected[key] !== item.expected[key]))
      throw new Error("מעמד או בעלות השתנו מאז שההחלטה נשמרה");
    decisions[item.id] = item.decision;
  }
  return decisions;
}

function orderedJson(value) {
  if (Array.isArray(value)) return value.map(orderedJson);
  if (value && typeof value === "object")
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, orderedJson(value[key])]));
  return value;
}

export function cipherCensusEvidence(row) {
  const { postUrl, postTitle, shapeUrl, ...positions } = row.positions ?? {};
  return JSON.stringify(orderedJson([
    row.search_term, row.scope, row.direction, row.skip_distance, row.start_index,
    row.term_norm, row.corpus_id, positions, row.engine_detail,
  ]));
}

export function attachCipherAudit(rows, bundle) {
  if (bundle?.version !== 1 || !Array.isArray(bundle.entries) || !Number.isFinite(Date.parse(bundle.measured_at)))
    throw new Error("קובץ האימות אינו תקין");
  const evidenceById = new Map(bundle.entries.map(entry => [entry.id, entry]));
  return rows.map(row => {
    const entry = evidenceById.get(row.id);
    if (!entry || entry.evidence !== cipherCensusEvidence(row)) return row;
    return { ...row, audit: entry.audit };
  });
}

// On-demand continuation of WorldStudy. No stored index, public DTO or
// contribution inferred from a numeric match or an author's display name.
import { normalizeResearchClaimForDuplicateCluster, projectWorldClaimOccurrences } from "./worldFindingClusters.js";
import { worldPreviewMaterialExclusion } from "./worldPreviewMaterialScope.js";
import { channelUpdateOccurrenceId } from "./worldContributorSourceLocator.js";
import { worldStudyHref } from "./worldLandingNavigation.js";

const claim = row => normalizeResearchClaimForDuplicateCluster(row.statement);
const fields = "id,created_at,kind,statement,terms,relates,value,contributor,source,source_ref,privacy_scope,status,parent_id,owner_person_id,promoted_node_id,engine_verified,engine_detail,meta";
const sourceId = row => {
  const id = channelUpdateOccurrenceId(row.source_ref);
  return id && row.source_ref.split("#")[0] === "channel_updates:" + id ? id : null;
};

async function pages(query, signal) {
  const rows = new Map();
  for (let offset = 0; ; offset += 100) {
    signal.throwIfAborted();
    const { data, error, count } = await query().order("id").range(offset,offset+99).abortSignal(signal);
    if (error || !Array.isArray(data) || !Number.isSafeInteger(count)) throw Error("claim_read_failed");
    for (const row of data) rows.set(row.id,row);
    if (rows.size !== offset + data.length) throw Error("claim_page_changed");
    if (rows.size === count) return [...rows.values()];
    if (data.length < 100 || rows.size > count) throw Error("claim_incomplete");
  }
}

export async function readWorldClaimOccurrences(anchor, { admin, signal, client, readSources } = {}) {
  if (admin !== true || !worldStudyHref(anchor?.id) || !sourceId(anchor) ||
      !anchor.contributor || !anchor.privacy_scope || !claim(anchor)) throw Error("claim_unavailable");
  if (!client || !readSources) {
    const [access, sources] = await Promise.all([
      import("./researchViewMode.js"), import("./contributorFindingsProjection.js"),
    ]);
    client = access.researchReaderForMode(access.PROJECTOR_MODE.ADMIN_ALL);
    readSources = sources.readChannelSourceOccurrences;
  }
  // Bounded candidate filter only. It cannot decide identity. Never put a
  // private statement in a search URL. Values, operators and fragments are
  // retained for the exact comparison, including conflicting value records.
  // Sample across the wording instead of scanning every row beginning with
  // a common prefix. This is a subsequence, never a criterion for grouping.
  const text = anchor.privacy_scope === "public" ? claim(anchor).match(/[א-ת]/gu) : null;
  const letters = text?.length > 6 ? Array.from({length:6}, (_,i) => text[Math.floor(i*(text.length-1)/5)]) : text;
  const scope = columns => client.from("research_objects").select(columns,{count:"exact"})
    .eq("contributor",anchor.contributor).eq("privacy_scope",anchor.privacy_scope);
  const candidates = await pages(() => {
    const q = scope("id,statement");
    return letters?.length ? q.ilike("statement","%" + letters.join("%") + "%") : q;
  }, signal);
  const ids = candidates.filter(row => claim(row) === claim(anchor)).map(row => row.id);
  if (!ids.includes(anchor.id)) throw Error("claim_changed");
  const rows = await pages(() => scope(fields).eq("parent_id",anchor.id),signal);
  if (worldStudyHref(anchor.parent_id)) ids.push(anchor.parent_id);
  for (let i=0;i<ids.length;i+=30) {
    const batch = ids.slice(i,i+30);
    rows.push(...await pages(() => scope(fields).in("id",batch),signal));
  }
  const eligible = rows.filter(r => worldStudyHref(r.id) && r.privacy_scope === anchor.privacy_scope &&
    r.contributor === anchor.contributor && !worldPreviewMaterialExclusion(r,"research_object") &&
    r.meta?.ext?.personal_scope?.scope !== "person_only" && r.meta?.ext?.revision?.superseded_by == null &&
    (claim(r) === claim(anchor) || r.id === anchor.parent_id || r.parent_id === anchor.id));
  const sources = new Map();
  const sourceIds = [...new Set(eligible.map(sourceId).filter(Boolean))];
  for (let i=0;i<sourceIds.length;i+=30) {
    signal.throwIfAborted();
    const batch = sourceIds.slice(i,i+30);
    for (const source of await readSources(client,batch)) {
      if (batch.includes(source.id) && !worldPreviewMaterialExclusion(source,"source_message")) sources.set(source.id,source);
    }
  }
  signal.throwIfAborted();
  const current = sources.get(sourceId(anchor));
  if (!current?.contributor_id) throw Error("claim_source_unconfirmed");
  const admitted = eligible.filter(row => sources.get(sourceId(row))?.contributor_id === current.contributor_id);
  const view = projectWorldClaimOccurrences(anchor,admitted);
  const bodies = new Map();
  for (const {row} of view.occurrences) {
    const source = sources.get(sourceId(row));
    if (!source.text?.trim()) continue;
    if (!bodies.has(source.text)) bodies.set(source.text,new Set());
    bodies.get(source.text).add(source.id);
  }
  const attach = entry => {
    const source = sources.get(sourceId(entry.row));
    return { ...entry, source, repeatedBody:bodies.get(source.text)?.size > 1 };
  };
  return { ...view, textCount:bodies.size, occurrences:view.occurrences.map(attach), comparisons:view.comparisons.map(attach) };
}

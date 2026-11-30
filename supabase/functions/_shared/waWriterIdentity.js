// Stable writer identity for WhatsApp channel sources (ZVI_STABLE_WRITER_BINDING_V1).
// Pure helpers shared by wa-channel-ingest and wa-channel-research-intake; no I/O.
// channel_updates.contributor_id is set ONLY on an unambiguous human alias hit.
// Bot/API, ambiguous and unmatched authors stay null (fail-closed); credit text is never rewritten here.

const clean = (v) => String(v || "").trim();

export const TZVI_MANUAL_RESEARCH_CONTRIBUTOR_ID = "c66f0464-0928-490e-be9b-66d8a87e7fc8";

export function requiresManualTzviResearch(contributorId, credit, writerIndex) {
  if (contributorId) return contributorId === TZVI_MANUAL_RESEARCH_CONTRIBUTOR_ID;
  return writerIndex.get(clean(credit))?.has(TZVI_MANUAL_RESEARCH_CONTRIBUTOR_ID) === true;
}

// A numeric credit can hold automation when it matches the verified account.
// It is never proof to attribute a source or to coalesce source occurrences.
export function normalizedWriterPhone(value) {
  const raw = clean(value);
  if (!/^\+?[\d() -]{8,20}(?:@c\.us)?$/i.test(raw)) return null;
  const digits = raw.split("@")[0].replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) return null;
  return digits.startsWith("0") ? "972" + digits.slice(1) : digits;
}

export function createTzviAutomationPolicy(contributor, verifiedPhones = [], complete = true) {
  const index = buildWriterIndex(contributor ? [contributor] : []);
  const phones = new Set([contributor?.phone, ...verifiedPhones].map(normalizedWriterPhone).filter(Boolean));
  return function hold(row, { failClosed = true } = {}) {
    if (requiresManualTzviResearch(row?.contributor_id, row?.credit, index)) return true;
    if (row?.contributor_id) return false;
    return phones.has(normalizedWriterPhone(row?.credit)) || (failClosed && (!contributor || !complete));
  };
}

export async function loadTzviAutomationPolicy(client) {
  const { data, error } = await client.from("contributors").select("id,display_name,wa_names,user_id,phone")
    .eq("id", TZVI_MANUAL_RESEARCH_CONTRIBUTOR_ID).maybeSingle();
  if (error || !data) return createTzviAutomationPolicy(null);
  if (!data.user_id) return createTzviAutomationPolicy(data);
  const links = await client.from("wa_account_links").select("phone").eq("user_id", data.user_id)
    .not("verified_at", "is", null);
  return createTzviAutomationPolicy(data, (links.data || []).map(row => row.phone), !links.error);
}

export function exactChannelSourceId(ref) {
  return /^channel_updates:([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})(?:#.*)?$/i.exec(clean(ref))?.[1] ?? null;
}

export async function holdsChannelSourceForManualResearch(client, id) {
  const { data, error } = await client.from("channel_updates").select("contributor_id,credit").eq("id", id).maybeSingle();
  if (error || !data) return true;
  if (data.contributor_id) return data.contributor_id === TZVI_MANUAL_RESEARCH_CONTRIBUTOR_ID;
  return (await loadTzviAutomationPolicy(client))(data);
}

// rows: contributors { id, display_name, wa_names }. Returns Map<alias, Set<contributor_id>>.
// An alias is any wa_names entry; display_name is also a key (contributors.display_name is not unique).
export function buildWriterIndex(rows) {
  const index = new Map();
  const add = (key, id) => {
    const k = clean(key);
    if (!k || !id) return;
    if (!index.has(k)) index.set(k, new Set());
    index.get(k).add(id);
  };
  for (const c of rows || []) {
    add(c?.display_name, c?.id);
    for (const alias of c?.wa_names || []) add(alias, c?.id);
  }
  return index;
}

// Returns the contributor id, or null when bot/API, unmatched or ambiguous.
export function resolveWriterContributorId(rawName, index, { isBotApi = false } = {}) {
  if (isBotApi) return null;
  const hit = index.get(clean(rawName));
  if (!hit || hit.size !== 1) return null;
  return [...hit][0];
}

// Trusted-author determination. Stable id wins; legacy credit/vip fallback is preserved.
// trustedContributorIds: Set of contributors.id with trusted=true.
export function isTrustedAuthor({ contributorId, credit }, { trustedContributorIds, vips, policy }) {
  if (contributorId && trustedContributorIds?.has(contributorId)) return true;
  if (policy?.admin_only === true && Array.isArray(policy?.admin_ids) && policy.admin_ids.length > 0) return true;
  const value = clean(credit);
  if (!value) return false;
  if (policy?.outgoing_contributor && value === clean(policy.outgoing_contributor)) return true;
  return (vips || []).some((vip) => {
    const name = clean(vip?.name_match);
    return !!name && (value === name || value.includes(name) || name.includes(value));
  });
}

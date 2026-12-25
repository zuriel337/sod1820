// "לדיון בקהילה" inside an OPENED Now row (ZURIEL 25.12.2026, option א): the link exists only after an existing community thread is verified, and the check
// never runs while the list is drawn, only when a row is opened and after it has been shown. It reuses the one discussion mechanism
// (communityDiscussion2029: sourceSubject / placeSubject / resolveDiscussion / readDiscussionRoots); no new reader, store or address.
//   - a source message (group or the reality channel) → sourceSubject(item); a post → placeSubject("post", id). Everything else has no subject here.
//   - a row already mapped to the one historical discussion (gilui-yomi) is that discussion itself in the feed, so it is not looked up again.
//   - the target is the canonical thread address /community/chat?thread=<root>, the NEWEST approved public root of that subject.
//   - a failed read, no root, or an unknown subject → null (nothing is shown, nothing is guessed).
// One shared request per subject and a short memory (positive and negative results 2 min, a failure 20 s), so reopening a row asks again only after it expires.
const TTL_MS = 120_000, FAIL_MS = 20_000;
const memory = new Map();
export const clearNowDiscussionCache = () => memory.clear();

export function nowDiscussionSubjectKey(model) {
  const item = model?.item || {};
  if (item.sourceKind === "group_message" || item.sourceKind === "channel_update") return /^channel_updates:/.test(String(item.sourceRef || "")) ? "source" : null;
  if (item.sourceKind === "post") return /^post:\d+$/.test(String(item.id || "")) ? "post" : null;
  return null;
}

async function lookup(model, { discussion }) {
  const kind = nowDiscussionSubjectKey(model);
  const api = discussion || await import("./community/communityDiscussion2029.js");
  const target = kind === "post" ? api.placeSubject("post", String(model.item.id).slice(5)) : kind === "source" ? api.sourceSubject(model.item) : null;
  if (!target || target.group === "gilui-yomi") return { key: null, href: null };
  const key = `${target.type}:${target.id}`;
  return { key, target, api };
}

export async function resolveNowDiscussionHref(model, { client = null, discussion = null, now = Date.now() } = {}) {
  if (!nowDiscussionSubjectKey(model)) return null;
  let subject;
  try { subject = await lookup(model, { discussion }); } catch { return null; }
  if (!subject.key) return null;
  const hit = memory.get(subject.key);
  if (hit && hit.until > now) return hit.promise;
  const promise = (async () => {
    const reader = client || (await import("./research/researchViewMode.js")).getPublicResearchClient();
    const target = await subject.api.resolveDiscussion(subject.target, reader);
    const { ids } = await subject.api.readDiscussionRoots(target, reader, 0);
    const root = target.root || ids?.[0] || null;
    return typeof root === "string" && /^[0-9a-f-]{36}$/i.test(root) ? `/community/chat?thread=${root}` : null;
  })();
  const entry = { promise, until: now + TTL_MS };
  memory.set(subject.key, entry);
  promise.catch(() => { entry.until = now + FAIL_MS; });
  return promise.catch(() => null);
}

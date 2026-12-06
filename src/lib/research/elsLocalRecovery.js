import { buildJourneyRestore, makeJourneySnapshot } from "../elsJourney.js";

const keyFor = (owner, record) => `sod1820:els-recovery:v1:${owner ?? "guest"}:${record ?? "new"}`;

export function readElsDraft(storage, owner, record, allowGuest = record === null, now = Date.now()) {
  try {
    const store = storage();
    for (const draftOwner of allowGuest && owner !== null ? [owner, null] : [owner]) {
      const key = keyFor(draftOwner, record);
      const raw = store.getItem(key);
      if (!raw || raw.length > 200000) continue;
      const draft = JSON.parse(raw);
      if (!draft || !Number.isFinite(draft.expires) || draft.record !== record || draft.owner !== draftOwner) continue;
      if (draft.expires <= now) { store.removeItem(key); continue; }
      return draft;
    }
    return null;
  } catch { return null; }
}

export function writeElsDraft(storage, context, state, input, view, form, now = Date.now()) {
  try {
    const snapshot = state?.verification?.state === "MATCH" ? makeJourneySnapshot(state) : null;
    const load = snapshot && buildJourneyRestore(snapshot);
    const item = load?.ok ? {
      ...load.loadItem, view: { ...view, showN: state.ui?.showN, findingRadius: state.ui?.findingRadius, zoom: state.ui?.zoom, fit: state.ui?.fit, heat: state.ui?.heat, niqqud: state.ui?.niqqud },
      desc: state.provenance?.desc || "", postUrl: state.provenance?.postUrl, postTitle: state.provenance?.postTitle,
      hideMain: Boolean(state.ui?.hideMain),
      searchWindow: state.searchWindow ?? null,
    } : null;
    if (!item && !input.query && !input.crossTerm && !input.crossThirdTerm) return true;
    const body = JSON.stringify({ ...context, expires: now + 24 * 60 * 60 * 1000, item, input, view, form });
    if (body.length > 200000) return false;
    storage().setItem(keyFor(context.owner, context.record), body);
    return true;
  } catch { return false; }
}

export function clearElsDraft(storage, owner, record, allowGuest) {
  try { const draft = readElsDraft(storage, owner, record, allowGuest); if (draft) storage().removeItem(keyFor(draft.owner, draft.record)); } catch { /* storage may be blocked */ }
}

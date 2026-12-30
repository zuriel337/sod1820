// "Take part" as the third kind of the ONE soft offer (ZURIEL 25.12.2026, 337; plan 1c7072be). Rules only, no store, no sender, no model and no cost.
// It is asked of a registered member only, only right after the member SAVED a calculated finding in this view (an explicit action; entering or staying alone asks nothing),
// at most once per visit together with the "save" offer, and it honours "not now" and "no more offers" exactly as they are honoured today (softOffer2029.js).
// The invitation leads to the public page of the finding's number, where "כאן" takes the contribution; nothing is written, approved or published from here.
import { offeredFinding } from "../research/softOffer2029.js";

export const PARTICIPATE_AFTER_MS = 4000;   // after the save settles; never at the moment of the click
const NUMBER_MAX = 9999999;                 // the same range a place accepts (hereCommunity2029.js, asNumber)

// The finding behind an entity and the public number page it belongs to; null for anything that is not a calculated finding with a place.
export function participateTarget(entity) {
  const finding = offeredFinding(entity);
  if (!finding || !Number.isSafeInteger(finding.value) || finding.value < 1 || finding.value > NUMBER_MAX) return null;
  return { expression: finding.expression, value: finding.value, href: "/number/" + finding.value };
}

// A registered member (not a guest, not an anonymous session) who has just saved, on a finding that has a place. The visit and rest rules are softOfferAllowed("participate").
export function participateEligible({ member, justSaved, entity }) {
  return member === true && justSaved === true ? participateTarget(entity) : null;
}

// Only a page that is public today is offered; an answer that did not arrive offers nothing. The same admission the number page itself reads.
export async function numberPageIsPublic(value, client) {
  try {
    const { data, error } = await client.rpc("is_number_indexable", { p_value: Number(value) });
    return !error && data === true;
  } catch { return false; }
}

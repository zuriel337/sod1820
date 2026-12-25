// "כאן · קהילה אחת" (ZURIEL 25.12.2026, 337): what members added from a page of the site and still waits for ZURIEL. A reader and two decisions over the existing
// admin-gated functions; no table, no store and no copy of a contribution. The server checks the administrator role inside each function.
//   read:    admin_pending_contributions, narrowed to the places of the site (the 700 or so old imported rows stay out of this list)
//   approve: approve_contribution with p_project=false. The SAME row becomes public in its place and is linked to the one tree, and its writer is told.
//            p_project=true would also copy it into another table, so it is never sent from here.
//   hide:    moderate_contribution "hidden". Nothing is deleted.
import { PLACE_WRITE } from "../community/placeContributionPolicy2029.js";
import { placeSubject, roomGematria, roomImageUrl, roomKindLabel } from "../community/communityDiscussion2029.js";
import { approveContribution, moderateContribution } from "../contributions.js";

export const PLACE_APPROVAL_LIMIT = 1000;
const WRITABLE = Object.freeze(Object.keys(PLACE_WRITE).filter(type => PLACE_WRITE[type] === true));
const FIELDS = "id,origin,status,deleted_at,thread_hidden_at,target_type,target_id,intent,author_name,title,body,image_url,gematria_claim,created_at";

export function placeApprovalRow(raw) {
  const place = placeSubject(raw?.target_type, raw?.target_id);
  if (!place || !WRITABLE.includes(place.type) || raw.origin !== "community_2029" || raw.status !== "pending" || raw.deleted_at || raw.thread_hidden_at) return null;
  const image = roomImageUrl(raw.image_url);
  return { id: raw.id, kind: raw.intent === "מקור" && image ? "תמונה" : roomKindLabel(raw.intent) || "תגובה", author: raw.author_name || "", title: raw.title || "",
    text: String(raw.body || ""), gematria: roomGematria(raw.gematria_claim), image, at: raw.created_at, place,
    // A post is stored by its number and its address is a slug, so it is named and not linked here.
    where: place.type === "number" ? "המספר " + place.id : place.type === "topic" ? "הנושא " + place.id : "פוסט " + place.id,
    href: place.type === "number" ? "/number/" + place.id : place.type === "topic" ? "/topic/" + encodeURIComponent(place.id) : null };
}

// A failed read is an error, never an empty list ("נתון חסר אינו אפס").
export async function readPlaceApprovals(client) {
  const { data, error } = await client.rpc("admin_pending_contributions", { p_limit: PLACE_APPROVAL_LIMIT })
    .select(FIELDS).eq("origin", "community_2029").in("target_type", WRITABLE);
  if (error || !Array.isArray(data)) throw error || new Error("לא נקרא");
  return data.map(placeApprovalRow).filter(Boolean).sort((a, b) => String(a.at).localeCompare(String(b.at)));
}

export const approvePlaceRow = (id, write = approveContribution) => write(id, { canonical: false, project: false });
export const hidePlaceRow = (id, write = moderateContribution) => write(id, "hidden");

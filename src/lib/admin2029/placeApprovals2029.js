// "כאן · קהילה אחת" (ZURIEL 25.12.2026, 337): every contribution that people sent and still waits for a decision. ONE reader: the front figure, the command room
// and the decision centre all count the rows it returns, so the numbers cannot differ. A reader and two decisions over the existing admin-gated functions; no
// table, no store and no copy of a contribution. The server checks the administrator role inside each function.
//   read:    admin_pending_contributions, without the hundreds of rows imported from the previous site (they have their own quiet list in the centre)
//   approve: approve_contribution with p_project=false. The SAME row becomes public in its place and is linked to the one tree, and its writer is told.
//            p_project=true would also copy it into another table, so it is never sent from here.
//   comment: moderate_contribution "approved". It is published where it was written and is not linked to the tree (ZURIEL 25.12.2026: only research and what enters the tree needs him).
//   hide:    moderate_contribution "hidden". Nothing is deleted.
import { placeSubject, roomGematria, roomImageUrl, roomKindLabel } from "../community/communityDiscussion2029.js";
import { approveContribution, moderateContribution } from "../contributions.js";

export const PLACE_APPROVAL_LIMIT = 1000;
export const IMPORTED_ORIGIN = "openweb";
export const CONTRIBUTION_FIELDS = "id,origin,status,deleted_at,thread_hidden_at,parent_id,target_type,target_id,intent,author_name,title,body,image_url,gematria_claim,created_at";

// Where it was written, in the reader's words. A post is stored by its number and its address is a slug: the centre looks the slug up, no address is guessed.
function whereOf(raw) {
  if (raw.origin === "whatsapp_dm") return { where: "הודעה פרטית בוואטסאפ", href: null, place: null, privateMessage: true };
  if (raw.origin === IMPORTED_ORIGIN) return { where: "תגובה מהאתר הקודם", href: null, place: null };
  const place = placeSubject(raw.target_type, raw.target_id);
  if (place?.type === "number") return { where: "המספר " + place.id, href: "/number/" + place.id, place };
  if (place?.type === "topic") return { where: "הנושא " + place.id, href: "/topic/" + encodeURIComponent(place.id), place };
  if (place?.type === "post") return { where: "פוסט " + place.id, href: null, place };
  if (raw.target_type === "home") return { where: "שיחת הקהילה", href: null, place: null, chat: true };
  return { where: "האתר", href: null, place };
}

export function placeApprovalRow(raw) {
  if (!raw?.id || raw.status !== "pending" || raw.deleted_at || raw.thread_hidden_at) return null;
  const image = roomImageUrl(raw.image_url);
  // A comment is conversation: it is published in its place and never enters the tree. Everything else is research and is decided one by one.
  return { id: raw.id, comment: raw.intent === "תגובה" && raw.origin !== "whatsapp_dm" && raw.origin !== IMPORTED_ORIGIN, kind: raw.intent === "מקור" && image ? "תמונה" : roomKindLabel(raw.intent) || "תגובה", author: raw.author_name || "", title: raw.title || "",
    text: String(raw.body || ""), gematria: roomGematria(raw.gematria_claim), image, at: raw.created_at, parent: raw.parent_id || null, origin: raw.origin || null, ...whereOf(raw) };
}

// A failed read is an error, never an empty list ("נתון חסר אינו אפס").
export async function readPlaceApprovals(client) {
  const { data, error } = await client.rpc("admin_pending_contributions", { p_limit: PLACE_APPROVAL_LIMIT })
    .select(CONTRIBUTION_FIELDS).or(`origin.is.null,origin.neq.${IMPORTED_ORIGIN}`);
  if (error || !Array.isArray(data)) throw error || new Error("לא נקרא");
  return data.filter(raw => raw?.origin !== IMPORTED_ORIGIN).map(placeApprovalRow).filter(Boolean).sort((a, b) => String(a.at).localeCompare(String(b.at)));
}

export const approvePlaceRow = (id, write = approveContribution) => write(id, { canonical: false, project: false });
export const publishCommentRow = (id, write = moderateContribution) => write(id, "approved");
export const hidePlaceRow = (id, write = moderateContribution) => write(id, "hidden");

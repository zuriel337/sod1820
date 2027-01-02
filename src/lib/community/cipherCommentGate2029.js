// Writing gate of the ONE comment room of a published cipher (337, 2.1.2027; plan #cipher-first-tasks). Pure: no network, no React.
// Three separate questions, never one:
//   is the cipher PUBLIC?   the library recheck (readPublicCipherTarget) gives the item or null; null hides the whole discussion, reading included.
//   is the visitor a MEMBER? a guest reads and is asked to sign in; only a verified, non-anonymous account may write.
//   is writing OPEN?         PLACE_RULES.cipher.write, flipped by ONE reviewed commit after the server guard (supabase/proposed/cipher-place-guard-337-20270102) is applied.
// The server is the real boundary (public gateway + the row guard); this only keeps an honest client from offering what the server will refuse.
import { PLACE_RULES } from "./placeContributionPolicy2029.js";

export const cipherWriteOpen = (rules = PLACE_RULES) => rules?.cipher?.write === true;

// item: the public library item (or null). auth: { loading, user, verified } as useAuth() gives it.
// -> { state: "hidden" | "waiting" | "guest" | "member", write: boolean }
//    hidden  the cipher is not public: no discussion at all
//    waiting the account is still being checked: no write control, no login prompt
//    guest   reads; the room offers «התחברות כדי להגיב»
//    member  reads; writes when write is true (write is false while the server guard is not applied)
export function cipherCommentGate({ item, auth, rules = PLACE_RULES } = {}) {
  if (!item || typeof item.id !== "string") return { state: "hidden", write: false };
  const user = auth?.user;
  const account = Boolean(user?.id) && user.is_anonymous !== true;
  if (auth?.loading || (account && !auth?.verified)) return { state: "waiting", write: false };
  if (!account) return { state: "guest", write: false };
  return { state: "member", write: cipherWriteOpen(rules) };
}

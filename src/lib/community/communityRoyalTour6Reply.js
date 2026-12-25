// Royal Community tour v6 — what the reply button does (337, 24.12.2026). Pure: the decision is made here, the publishing function is handed in.
// It decides nothing the chat does not: the same lock (communityActionsLocked), the same sign-in and verification, the same «own words» rule and the same 1500-character limit.
// In the read-only review build the lock is on, so a reply stays a local draft there; in the published artifact the same code publishes through the chat's own publisher.
export const MAX_REPLY6 = 1500;

// locked: the chat's lock. user / verified / loading: from AuthContext (verified comes from Auth.getUser, never from metadata).
export function replyMode({ locked = true, loading = false, user = null, verified = false } = {}) {
  if (locked) return "preview";
  if (loading) return "wait";
  if (!user?.id || user.is_anonymous === true) return "guest";
  if (verified !== true) return "unverified";
  return "live";
}

export const MODE_NOTE6 = Object.freeze({
  preview: "זו תצוגה מקדימה לקריאה בלבד: התגובה נראית בשיחה כטיוטה ואינה נשלחת או נשמרת.",
  wait: "בודקים את ההתחברות…",
  guest: "כדי לפרסם תגובה בקהילה יש להירשם או להתחבר.",
  unverified: "החשבון עדיין לא אומת. אפשר לפרסם אחרי האימות.",
  live: "",
});

// Returns {kind:"published", row} | {kind:"draft", row} | {kind:"blocked", reason} | {kind:"failed"}; the text is never lost on a failure.
export async function submitReply({ mode, body, plainLength, ownWords = true, parentId, authorName = null, publish, now = () => new Date().toISOString() }) {
  const text = String(body || "").trim();
  if (!plainLength || !text) return { kind: "blocked", reason: "empty" };
  if (plainLength > MAX_REPLY6) return { kind: "blocked", reason: "too_long" };
  if (!ownWords) return { kind: "blocked", reason: "own_words" };
  if (!parentId) return { kind: "blocked", reason: "no_parent" };
  const row = published => ({ id: (published ? "published-" : "draft-") + parentId + "-" + now(), parentId, body: text, authorName: authorName || "אתם", authorKey: null, origin: "community_2029",
    createdAt: now(), reactions: {}, isDeleted: false, media: null, shareHref: null, postLink: null, published });
  if (mode === "preview") return { kind: "draft", row: row(false) };
  if (mode !== "live") return { kind: "blocked", reason: mode };
  if (typeof publish !== "function") return { kind: "blocked", reason: "no_publisher" };
  try { await publish({ body: text, parentId, authorName }); } catch { return { kind: "failed" }; }
  return { kind: "published", row: row(true) };
}

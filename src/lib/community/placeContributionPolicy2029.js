// ONE source of truth for what may be written INTO A PLACE of the site (ZURIEL 25.12.2026, «כאן · קהילה אחת», 337). No imports: the public-reading transport worker and
// the client read the same table, so opening a place type is ONE reviewed commit (flip its PLACE_WRITE entry), and only after the server guard
// (supabase/proposed/here-one-community-337-20261225) is applied and verified. A number, a post and a topic are open together with that guard (337, 25.12.2026); a book and a journey have no public reader in the database yet and stay closed.
//
// The worker runs as serialised source (buildPublicReadingWorker), so the decision is ONE self-contained function that takes its rules as an argument; the rules travel
// in the worker's policy object like every other table of the worker.
//
// Boundaries, never mixed:
//   this file / transport.js  SHAPE only: who may be asked to write what where. It cannot know whether a place is public or a method key is registered.
//   the server guard (SQL)    the truth: public place, account, kind shape, registered method, the writer's own folder for a picture.
// The old paths stay exactly as they were: a plain comment into the Community chat (home/community) and into a public post.
export const PLACE_WRITE = Object.freeze({ __proto__: null, number: true, post: true, topic: true, book: false, journey: false });
export const PLACE_KINDS = Object.freeze(["תגובה", "תצפית", "חידוש", "מקור", "קשר", "גימטריה"]);
export const PLACE_BODY_MAX = 6000;
export const PLACE_STORAGE_HOST = "linswmnnkjxvweumprav.supabase.co";

export const PLACE_RULES = Object.freeze({
  write: PLACE_WRITE,
  kinds: PLACE_KINDS,
  bodyMax: PLACE_BODY_MAX,
  host: PLACE_STORAGE_HOST,
  // Id shapes as regular-expression sources. journey = slug or slug#station, both slugs.
  slug: "^[^/\\\\?#\\s,()\"\\u0000-\\u001f]{1,200}$",
  ids: Object.freeze({ number: "^[1-9]\\d{0,6}$", post: "^[1-9]\\d{0,9}$" }),
  // A published public cipher is a PLACE for plain comments only (337, 2.1.2027): the same room that already holds its older comments (target_type "els"),
  // so the history and the new comments stay one thread. Closed here until the server guard (supabase/proposed/cipher-place-guard-337-20270102) is
  // applied and verified, and then opened by ONE reviewed commit that flips write to true. It is not a PLACE_WRITE type: a cipher keeps its own subject rules.
  cipher: Object.freeze({ write: false, id: "^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$" }),
});

// body: the parsed add_contribution call. uid: the verified writer. rules: PLACE_RULES (a test may pass another).
// → { ok: true, route: "chat" | "post" | "place", type, id } or { ok: false }. route "post" means: the caller still checks that the post is public, as it always did.
// Self-contained on purpose (no outer names): it is serialised into the worker with Function.prototype.toString.
export function placeContributionDecision(body, uid, rules) {
  const no = { ok: false };
  const KEYS = "p_author_name,p_body,p_gematria_claim,p_image_url,p_intent,p_origin,p_parent_id,p_target_id,p_target_type,p_title";
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const points = value => Array.from(value).length;
  const slug = id => typeof id === "string" && new RegExp(rules.slug).test(id);
  const shape = (type, id) => typeof id === "string" && (type === "journey" ? id.split("#").length < 3 && id.split("#").every(slug)
    : type === "topic" || type === "book" ? slug(id) : Object.prototype.hasOwnProperty.call(rules.ids, type) && new RegExp(rules.ids[type]).test(id));
  if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).sort().join(",") !== KEYS) return no;
  const { p_intent: intent, p_target_type: type, p_target_id: id, p_parent_id: parent, p_gematria_claim: claim, p_image_url: image, p_author_name: author } = body;
  if (body.p_origin !== "community_2029" || body.p_title !== null) return no;
  if (typeof body.p_body !== "string" || !body.p_body.trim() || points(body.p_body) > rules.bodyMax) return no;
  if (!(parent === null || typeof parent === "string" && UUID.test(parent))) return no;
  const plain = intent === "תגובה" && claim === null && image === null;
  const named = author === null || typeof author === "string" && author.length <= 200;
  // The two doors that existed before: unchanged in what they accept.
  if (plain && type === "home" && id === "community" && named) return { ok: true, route: "chat", type, id };
  if (plain && type === "post" && shape("post", id) && named) return { ok: true, route: "post", type, id };
  // A published cipher: a plain comment (or an answer to one) only, no author override; the server checks that the cipher is published and public.
  if (plain && type === "els" && named && author === null && rules.cipher && rules.cipher.write === true && typeof id === "string" && new RegExp(rules.cipher.id, "i").test(id)) return { ok: true, route: "place", type, id };
  // New door: a place, only when its entry is open, and then only the six kinds.
  if (typeof type !== "string" || !["number", "post", "topic", "book", "journey"].includes(type) || rules.write[type] !== true || !shape(type, id)) return no;
  if (!rules.kinds.includes(intent) || author !== null) return no;
  if (parent !== null && !plain) return no;                       // an answer is always a plain comment, in the same place (the server checks the place)
  if (intent === "גימטריה") {
    // exactly {value: a positive whole number, claim: the phrase, method: a method key}; the registry check is the server's
    if (!claim || typeof claim !== "object" || Array.isArray(claim) || Object.keys(claim).sort().join(",") !== "claim,method,value") return no;
    if (!(Number.isSafeInteger(claim.value) && claim.value >= 1) || typeof claim.claim !== "string" || !claim.claim.trim() || points(claim.claim) > 300
      || typeof claim.method !== "string" || !claim.method.trim() || points(claim.method) > 80) return no;
  } else if (claim !== null) return no;
  if (image !== null) {
    // a public object of this project's Storage, in the writer's OWN folder: gallery/community/<writer uid>/<uuid>.<image extension>
    if (intent !== "מקור" || typeof uid !== "string" || !UUID.test(uid) || typeof image !== "string" || image.length > 2000) return no;
    const host = String(rules.host).replace(/\./g, "\\.");
    if (!new RegExp("^https://" + host + "/storage/v1/object/public/gallery/community/" + uid.toLowerCase()
      + "/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(jpe?g|png|webp|gif)$", "i").test(image)) return no;
  }
  return { ok: true, route: type === "post" ? "post" : "place", type, id };
}

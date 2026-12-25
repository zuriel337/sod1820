// «כאן · קהילה אחת» (ZURIEL 25.12.2026, 337): the ONE shape table of what may be written into a place. Closed by default; the two old doors unchanged byte for byte;
// each new kind only with its own shape. Whether a place is public / a method registered / a picture the writer's own is the database guard's job (verify-realpg.sh).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PLACE_BODY_MAX, PLACE_KINDS, PLACE_RULES, PLACE_WRITE, placeContributionDecision } from "../src/lib/community/placeContributionPolicy2029.js";
import { PLACE_TYPES, placeSubject, PLACE_WRITE as DISCUSSION_WRITE } from "../src/lib/community/communityDiscussion2029.js";

const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const UID = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const IMG = uid => `https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/gallery/community/${uid}/33333333-3333-4333-8333-333333333333.png`;
const base = { p_intent: "תגובה", p_origin: "community_2029", p_body: "שלום", p_target_type: "home", p_target_id: "community", p_parent_id: null, p_title: null, p_gematria_claim: null, p_author_name: null, p_image_url: null };
const CLOSED = Object.freeze({ number: false, post: false, topic: false, book: false, journey: false });
const open = Object.freeze({ number: true, post: true, topic: true, book: true, journey: true });
const GEM = Object.freeze({ value: 358, claim: "משיח", method: "רגיל" });
const D = (b, o = {}) => placeContributionDecision(b, "uid" in o ? o.uid : UID, { ...PLACE_RULES, write: o.write || PLACE_WRITE });
const place = (type, id, extra = {}, o = {}) => D({ ...base, p_target_type: type, p_target_id: id, ...extra }, { write: open, ...o });

// The rule exactly as the worker held it before this change: the oracle for «unchanged».
const uuid = v => typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
function before(body) {
  const keys = Object.keys(body).sort().join(",");
  return !(keys !== "p_author_name,p_body,p_gematria_claim,p_image_url,p_intent,p_origin,p_parent_id,p_target_id,p_target_type,p_title"
    || body.p_origin !== "community_2029" || body.p_intent !== "תגובה"
    || !(body.p_target_type === "home" && body.p_target_id === "community"
      || body.p_target_type === "post" && typeof body.p_target_id === "string" && /^[1-9]\d{0,9}$/.test(body.p_target_id))
    || body.p_title !== null || body.p_gematria_claim !== null || body.p_image_url !== null
    || !(body.p_parent_id === null || uuid(body.p_parent_id))
    || typeof body.p_body !== "string" || !body.p_body.trim() || Array.from(body.p_body).length > 6000
    || !(body.p_author_name === null || typeof body.p_author_name === "string" && body.p_author_name.length <= 200));
}

test("open exactly where the database guard has a public reader, one table, and it agrees with the discussion model", () => {
  assert.ok(Object.isFrozen(PLACE_WRITE));
  assert.deepEqual({ ...PLACE_WRITE }, { number: true, post: true, topic: true, book: false, journey: false });
  assert.deepEqual(Object.keys(PLACE_WRITE).sort(), [...PLACE_TYPES].sort());
  assert.deepEqual({ ...DISCUSSION_WRITE }, { ...PLACE_WRITE }, "the client table and the worker table must be the same table");
  assert.deepEqual([...PLACE_KINDS], ["תגובה", "תצפית", "חידוש", "מקור", "קשר", "גימטריה"]);
  // the id shapes of the worker are the discussion model's id shapes (an open place, a plain comment, one corpus)
  for (const [type, id] of [["number", "358"], ["number", "0"], ["number", "12345678"], ["post", "5147"], ["post", "05147"], ["topic", "a-b"], ["topic", "a/b"], ["book", "ahavat-torah"],
    ["journey", "a"], ["journey", "a#st-1"], ["journey", "a#b#c"], ["journey", ""], ["life", "1"], ["topic", "x y"], ["topic", "x".repeat(201)], ["topic", 'a"b']])
    assert.equal(place(type, id).ok, Boolean(placeSubject(type, id)), type + " " + id);
});

test("the two old doors accept exactly what they accepted before (a matrix of 2,000+ bodies), and nothing new while closed", () => {
  const vary = {
    p_intent: ["תגובה", "תצפית", "חידוש", "מקור", "קשר", "גימטריה", "שאלה", "", null],
    p_origin: ["community_2029", "broadcast", "openweb"],
    p_target_type: ["home", "post", "number", "topic", "book", "journey", "constructor"],
    p_target_id: ["community", "5147", "05147", "358", "x", "12345678901", "", null, 5147],
    p_parent_id: [null, "33333333-3333-4333-8333-333333333333", "nope"],
    p_author_name: [null, "x", "y".repeat(201)],
    p_gematria_claim: [null, GEM],
    p_image_url: [null, IMG(UID)],
    p_title: [null, "t"],
    p_body: ["שלום", "  ", "x".repeat(6001), "x".repeat(6000), 7],
  };
  let n = 0;
  const walk = (keys, acc) => {
    if (!keys.length) { n++; const body = { ...acc }; assert.equal(D(body, { write: CLOSED }).ok, before(body), JSON.stringify(body).slice(0, 160)); return; }
    const [k, ...rest] = keys;
    for (const v of vary[k]) walk(rest, { ...acc, [k]: v });
  };
  // a full cross product is ~10^9: take the product over the shape fields, and vary the rest one at a time around the valid base
  walk(["p_intent", "p_target_type", "p_target_id", "p_gematria_claim", "p_image_url"], { ...base });
  for (const k of ["p_origin", "p_parent_id", "p_author_name", "p_title", "p_body"]) for (const v of vary[k]) {
    for (const [t, i] of [["home", "community"], ["post", "5147"], ["number", "358"]]) { n++; const b = { ...base, p_target_type: t, p_target_id: i, [k]: v }; assert.equal(D(b, { write: CLOSED }).ok, before(b), k + "=" + String(v).slice(0, 20)); }
  }
  for (const extra of [{ x: 1 }, { author_user_id: UID }]) { const b = { ...base, ...extra }; assert.equal(D(b).ok, false); assert.equal(before(b), false); }
  const { p_title, ...short } = base; assert.equal(D(short).ok, false); assert.equal(before(short), false);
  assert.ok(n > 2000, "matrix size " + n);
  assert.equal(D({ ...base }).route, "chat");
  assert.equal(D({ ...base, p_target_type: "post", p_target_id: "5147" }).route, "post");
});

test("an open place takes the six kinds, each only in its own shape", () => {
  const into = (type, id, extra, o = {}) => D({ ...base, p_target_type: type, p_target_id: id, ...extra }, { write: open, ...o });
  for (const [type, id] of [["number", "358"], ["topic", "mashiach"], ["book", "ahavat-torah"], ["journey", "a#st-1"]]) {
    for (const intent of ["תגובה", "תצפית", "חידוש", "קשר"]) assert.deepEqual(into(type, id, { p_intent: intent }), { ok: true, route: "place", type, id }, type + intent);
    assert.equal(into(type, id, { p_intent: "גימטריה", p_gematria_claim: GEM }).ok, true);
    assert.equal(into(type, id, { p_intent: "מקור", p_image_url: IMG(UID) }).ok, true);
    assert.equal(into(type, id, { p_intent: "מקור" }).ok, true, "a source note needs no picture");
  }
  assert.equal(into("post", "5147", { p_intent: "תצפית" }).route, "post", "a post hint still goes through the public-post check");
  for (const bad of [{ p_intent: "גימטריה" }, { p_intent: "תצפית", p_gematria_claim: GEM }, { p_intent: "תצפית", p_image_url: IMG(UID) }, { p_intent: "חידוש", p_image_url: IMG(UID) },
    { p_intent: "מקור", p_image_url: IMG(OTHER) }, { p_intent: "מקור", p_image_url: "https://example.com/a.png" }, { p_title: "t" }, { p_author_name: "x" },
    { p_intent: "שאלה" }, { p_intent: "צופן" }, { p_intent: "השערה" }, { p_origin: "openweb" }, { p_body: " " }, { p_body: "x".repeat(PLACE_BODY_MAX + 1) }]) {
    assert.equal(into("number", "358", bad).ok, false, JSON.stringify(bad).slice(0, 80));
  }
  assert.equal(into("number", "0358", { p_intent: "תצפית" }).ok, false);
  assert.equal(into("life", "1", {}).ok, false);
  assert.equal(into("constructor", "1", {}).ok, false);
});

test("an answer is always a plain comment, and a closed type stays closed even when the others are open", () => {
  const P = "33333333-3333-4333-8333-333333333333";
  const into = (extra, write) => D({ ...base, p_target_type: "number", p_target_id: "358", p_parent_id: P, ...extra }, { write });
  assert.equal(into({}, open).ok, true);
  for (const k of [{ p_intent: "תצפית" }, { p_intent: "גימטריה", p_gematria_claim: GEM }, { p_intent: "מקור", p_image_url: IMG(UID) }]) assert.equal(into(k, open).ok, false);
  assert.equal(D({ ...base, p_target_type: "journey", p_target_id: "a", p_intent: "תצפית" }, { write: { ...open, journey: false } }).ok, false);
  assert.equal(D({ ...base, p_target_type: "number", p_target_id: "358", p_intent: "תצפית" }, { write: { ...open, number: false } }).ok, false);
  assert.equal(D({ ...base, p_target_type: "number", p_target_id: "358" }, { write: CLOSED }).ok, false, "even a plain comment: closed");
});

test("gematria shape: exactly {value, claim, method}, a positive whole number, readable text", () => {
  const g = claim => place("number", "358", { p_intent: "גימטריה", p_gematria_claim: claim }).ok;
  assert.equal(g(GEM), true);
  for (const bad of [null, [], "358", {}, { ...GEM, extra: 1 }, { value: 358, claim: "x" }, { ...GEM, value: 0 }, { ...GEM, value: -3 }, { ...GEM, value: 3.5 }, { ...GEM, value: "358" },
    { ...GEM, value: Number.MAX_SAFE_INTEGER + 2 }, { ...GEM, claim: "  " }, { ...GEM, claim: "x".repeat(301) }, { ...GEM, method: "" }, { ...GEM, method: "x".repeat(81) }, { ...GEM, method: 5 }]) assert.equal(g(bad), false, JSON.stringify(bad));
});

test("a picture: this project's public Storage, the writer's OWN folder, an image extension, https, nothing else", () => {
  const i = (url, o = {}) => place("number", "358", { p_intent: "מקור", p_image_url: url }, o).ok;
  assert.equal(i(IMG(UID)), true);
  assert.equal(i(IMG(UID).replace(/\.png$/, ".JPG"), { uid: UID.toUpperCase() }), true);
  for (const bad of [IMG(OTHER), IMG(UID).replace("https:", "http:"), IMG(UID).replace("linswmnnkjxvweumprav", "example"), IMG(UID).replace(".png", ".pdf"), IMG(UID).replace(".png", ".mp4"),
    IMG(UID) + "?x=1", IMG(UID).replace("/gallery/community/", "/gallery/sod1820/"), IMG(UID).replace("33333333-3333-4333-8333-333333333333", "a"), IMG(UID).replace("/community/", "/community/../"),
    "javascript:alert(1)", "", 5, "x".repeat(2100)]) assert.equal(i(bad), false, String(bad).slice(0, 60));
  assert.equal(i(IMG(UID), { uid: null }), false);
  assert.equal(i(IMG(UID), { uid: "not-a-uuid" }), false);
});

test("the worker reads this one table and keeps no second copy", () => {
  const transport = read("public-reading-deploy/transport.js");
  assert.match(transport, /import \{ PLACE_RULES, placeContributionDecision \} from "..\/src\/lib\/community\/placeContributionPolicy2029\.js"/);
  assert.match(transport, /placeContributionDecision\(body, uid, policy\.placeRules\)/);
  assert.match(transport, /placeRules: PLACE_RULES/);
  assert.match(transport, /\$\{placeContributionDecision\.toString\(\)\}/, "the function travels with the worker source");
  assert.doesNotMatch(transport, /p_intent !== "תגובה"|PLACE_WRITE\s*=/);
  const standalone = placeContributionDecision.toString();
  for (const outer of ["PLACE_WRITE", "PLACE_RULES", "PLACE_KINDS", "PLACE_BODY_MAX"]) assert.doesNotMatch(standalone, new RegExp("\\b" + outer + "\\b"), "serialised function refers to " + outer);
  assert.doesNotMatch(read("src/lib/community/placeContributionPolicy2029.js"), /^\s*import\s/m, "no imports: the worker takes it as is");
});

test("the serialised copy (what the worker really runs) decides exactly like the module, with only its arguments", () => {
  const detached = new Function("return " + placeContributionDecision.toString())();     // no module scope: a stray outer name would throw here
  const rules = JSON.parse(JSON.stringify({ ...PLACE_RULES, write: open }));               // the policy object travels as JSON
  const bodies = [base, { ...base, p_target_type: "post", p_target_id: "5147" }, { ...base, p_target_type: "number", p_target_id: "358", p_intent: "גימטריה", p_gematria_claim: GEM },
    { ...base, p_target_type: "topic", p_target_id: "x", p_intent: "מקור", p_image_url: IMG(UID) }, { ...base, p_target_type: "journey", p_target_id: "a#st-1", p_intent: "תצפית" },
    { ...base, p_target_type: "number", p_target_id: "358", p_intent: "שאלה" }, { ...base, p_title: "t" }, { ...base, p_origin: "x" }];
  for (const b of bodies) assert.deepEqual(detached(b, UID, rules), placeContributionDecision(b, UID, { ...PLACE_RULES, write: open }), JSON.stringify(b).slice(0, 90));
  assert.equal(detached({ ...base, p_target_type: "book", p_target_id: "ahavat-torah" }, UID, JSON.parse(JSON.stringify(PLACE_RULES))).ok, false, "closed travels closed");
});

test("the SQL proposal and the worker agree on the kinds, the host and the folder rule, grant nothing, and roll back everything it creates", () => {
  const dir = "supabase/proposed/here-one-community-337-20261225/";
  const sql = read(dir + "01-place-contribution-guard.sql"), back = read(dir + "01-place-contribution-guard.rollback.sql");
  assert.match(sql, /^-- REVIEW ONLY, NOT APPLIED/);
  assert.match(sql, /8657d4a45fea813be9f993c7b1ce39c4/);
  const kinds = /array\['תגובה', 'תצפית', 'חידוש', 'מקור', 'קשר', 'גימטריה'\]/.exec(sql);
  assert.ok(kinds, "the six kinds");
  assert.deepEqual(kinds[0].match(/'([^']+)'/g).map(x => x.slice(1, -1)), [...PLACE_KINDS]);
  assert.ok(sql.includes(PLACE_RULES.host.replace(/\./g, "\\.")), "the same Storage host");
  assert.match(sql, /gallery\/community\/' \|\| auth\.uid\(\)::text/);
  assert.doesNotMatch(sql.replace(/^--.*$/gm, ""), /\bGRANT\b/i, "nothing is granted");
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.community_place_public_v2\(text, text\) FROM PUBLIC, anon, authenticated/);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.rc_place_contribution_guard_v2\(\) FROM PUBLIC, anon, authenticated/);
  assert.match(sql, /book, journey: no reader bound yet, so closed/);
  assert.doesNotMatch(sql, /\b(delete|update|truncate)\b\s+(from\s+)?public\.research_contributions/i, "no row is touched");
  for (const created of ["community_place_public_v2(text, text)", "rc_place_contribution_guard_v2()", "trg_01_rc_place_guard_v2"]) assert.ok(back.includes(created), "rollback: " + created);
  assert.match(sql, /superseded 01-place-comment-guard \(v1\) is applied/);
  assert.equal(PLACE_RULES.write, PLACE_WRITE);
});

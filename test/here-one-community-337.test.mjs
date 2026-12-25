// "כאן · קהילה אחת" (ZURIEL 25.12.2026, 337): the rules of taking part from any place. One record per addition, the place comes from the address, a private room gives no
// place, a kind opens for a place only with its server guard, and nothing but the writer's own words and the named facts is sent.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HERE_KINDS, clearHereDraft, composeHere, emptyHereDraft, loadHereDraft, openKinds, placeHere, readOwnWaiting, saveHereDraft, sendFailure } from "../src/lib/community/hereCommunity2029.js";
import { PLACE_WRITE, ROOM_KIND_LABEL } from "../src/lib/community/communityDiscussion2029.js";
import { PLACE_RULES, placeContributionDecision } from "../src/lib/community/placeContributionPolicy2029.js";

const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const POST = { type: "post", id: "5144" }, NUMBER = { type: "number", id: "358" };

test("the place is the page the reader stands on; a post by its own id, a number, a topic and a book by their address", () => {
  const at = (surface, href, subject, focus) => { const p = placeHere({ surface, href, context: { subject }, focus }); return p && p.type + ":" + p.id; };
  assert.equal(at("number", "/number/358"), "number:358");
  assert.equal(at("number", "/2029/number/358?x=1"), "number:358");
  assert.equal(at("topic", "/topic/%D7%9E%D7%A9%D7%99%D7%97"), "topic:משיח");
  assert.equal(at("books", "/book/ahavat-torah"), "book:ahavat-torah");
  assert.equal(at("post", "/some-post", { type: "post", id: "5144" }), "post:5144");
  assert.equal(at("post", "/some-post", { type: "number", id: "358" }, { value: 358 }), null, "a post without its own id never falls back to a number");
  assert.equal(at("start", "/calculator", null, { value: 358 }), "number:358", "a page with no public subject stands on the number in focus");
  assert.equal(at("start", "/calculator", null, { value: 0 }), null);
  assert.equal(at("home", "/", null, null), null);
});

test("the private rooms and the control room give no place, even with a number in focus", () => {
  for (const href of ["/2029/me/notes", "/2029/me", "/life-journey", "/life-journey/x", "/me"]) assert.equal(placeHere({ surface: "journey", href, focus: { value: 358 } }), null, href);
  assert.equal(placeHere({ surface: "control", href: "/2029/control", focus: { value: 358 } }), null);
});

test("as shipped: a post takes a plain comment (the live call), every other place is read only, an unknown place takes nothing", () => {
  assert.deepEqual(openKinds(POST).map(k => k.id), ["say"]);
  for (const place of [NUMBER, { type: "topic", id: "x" }, { type: "book", id: "x" }, { type: "journey", id: "x" }, { type: "life", id: "1" }, null]) assert.deepEqual(openKinds(place), []);
  assert.match(composeHere("hint", { body: "x" }, { place: NUMBER }).error, /עוד לא נפתחה/);
  assert.match(composeHere("hint", { body: "x" }, { place: POST }).error, /עוד לא נפתחה/, "only the plain comment is live on a post");
});

test("a comment is one community row on its own place, with nothing else in it", () => {
  const { payload } = composeHere("say", { ...emptyHereDraft(), body: "  שלום  ", source: "לא נשלח", to: "לא נשלח" }, { place: POST, about: { expression: "משיח", method: "רגיל", value: 358 } });
  assert.deepEqual(payload, { intent: "תגובה", origin: "community_2029", body: "שלום", targetType: "post", targetId: "5144", gematriaClaim: null, imageUrl: null });
  assert.equal(composeHere("say", { body: "   " }, { place: POST }).field, "body");
  assert.match(composeHere("say", { body: "א".repeat(6001) }, { place: POST }).error, /ארוך מדי/);
});

// The same rules once a place is open: the module is loaded again with the one switch turned on in memory. The repository's own switch stays off (community-places-337).
const opened = async () => {
  const { registerHooks } = await import("node:module");
  const hooks = registerHooks({ load(url, context, next) {
    const out = next(url, context);
    return /placeContributionPolicy2029\.js\?open/.test(url) ? { ...out, source: String(out.source).replace("number: false, post: false", "number: true, post: true") } : out;
  }, resolve(spec, context, next) {
    const out = next(spec, context);
    return /\.js\?open/.test(context.parentURL || "") && /(communityDiscussion2029|placeContributionPolicy2029)\.js$/.test(out.url) ? { ...out, url: out.url + "?open" } : out;
  } });
  try { return await import("../src/lib/community/hereCommunity2029.js?open"); } finally { hooks.deregister(); }
};

test("when a place opens, all seven kinds become existing intents, and each asks only for what makes it checkable", async () => {
  const here = await opened();
  assert.deepEqual(here.openKinds(NUMBER).map(k => k.label), ["תגובה", "רמז", "גימטריה", "תובנה", "תמונה", "תיעוד", "קשר"]);
  assert.deepEqual(here.openKinds({ type: "topic", id: "x" }), [], "each place type opens on its own");
  const about = { expression: "משיח", method: "רגיל", value: 358 };
  const send = (kind, draft, extra) => here.composeHere(kind, { ...here.emptyHereDraft(), ...draft }, { place: NUMBER, about, ...extra });
  assert.equal(send("hint", { body: "רמז", source: "תהלים ע״ח" }).payload.body, "רמז\n\nעל: משיח, רגיל, 358\nמקור: תהלים ע״ח");
  assert.equal(send("insight", { body: "תובנה" }, { about: null }).payload.body, "תובנה", "no empty lines");
  assert.equal(send("link", { body: "א" }).field, "to");
  assert.equal(send("doc", { body: "א" }).field, "source");
  assert.equal(send("doc", { body: "מה שקרה", source: "עיתון", when: "2026-12-24" }, { about: null }).payload.body, "מה שקרה\n\nתאריך האירוע: 2026-12-24\nמקור: עיתון");
  assert.equal(send("doc", { body: "א", source: "ב", when: "אתמול" }, { about: null }).payload.body, "א\n\nמקור: ב", "only a real date is written as a date");
  assert.equal(send("image", { body: "א", credit: "אני" }).field, "image");
  assert.equal(send("image", { body: "א" }, { image: "u" }).field, "credit");
  const picture = send("image", { body: "א", credit: "דנה" }, { image: "https://x/y.png", about: null }).payload;
  assert.equal(picture.intent, "מקור"); assert.equal(picture.imageUrl, "https://x/y.png"); assert.equal(picture.body, "א\n\nצילום: דנה");
  assert.equal(send("gem", { body: "א", phrase: "נחש", method: "רגיל" }).field, "phrase", "no value from the engine, no claim");
  const gem = send("gem", { body: "א", phrase: " נחש ", method: "רגיל" }, { value: 358 }).payload;
  assert.deepEqual(gem.gematriaClaim, { value: 358, claim: "נחש", method: "רגיל" }); assert.equal(gem.imageUrl, null);
  for (const kind of here.HERE_KINDS) if (kind.id !== "say" && kind.id !== "image") assert.equal(ROOM_KIND_LABEL[kind.intent] || kind.intent, kind.label, kind.id + " is named in the room as it was chosen");
});

test("the screen and the gateway share one table, and everything the screen composes is a shape the gateway admits once the place is open", async () => {
  assert.equal(PLACE_WRITE, PLACE_RULES.write);
  const here = await opened(), uid = "00000000-0000-4000-8000-000000000001", image = "https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/gallery/community/" + uid + "/10000000-0000-4000-8000-000000000009.jpg";
  const draft = { body: "מילים", phrase: "נחש", method: "רגיל", source: "מקור", credit: "דנה", when: "2026-12-24", to: "דוד" }, rules = { ...PLACE_RULES, write: { number: true } };
  for (const kind of here.HERE_KINDS) {
    const p = here.composeHere(kind.id, draft, { place: NUMBER, about: { expression: "משיח", method: "רגיל", value: 358 }, value: 358, image }).payload;
    const call = { p_intent: p.intent, p_origin: p.origin, p_body: p.body, p_target_type: p.targetType, p_target_id: p.targetId, p_parent_id: null, p_title: null, p_gematria_claim: p.gematriaClaim, p_author_name: null, p_image_url: p.imageUrl };
    assert.deepEqual(placeContributionDecision(call, uid, rules), { ok: true, route: "place", type: "number", id: "358" }, kind.id);
    assert.equal(placeContributionDecision(call, uid, PLACE_RULES).ok, false, kind.id + " is refused as shipped");
  }
});

test("every kind is one existing stored kind; no kind is invented here", () => {
  const known = ["תגובה", "חידוש", "תצפית", "מקור", "גימטריה", "קשר"];
  assert.ok(HERE_KINDS.every(kind => known.includes(kind.intent)));
  assert.equal(HERE_KINDS.filter(kind => kind.live).length, 1);
});

test("the writer's waiting rows: only their own, only pending, only this place, and marked as not public", async () => {
  const calls = [], row = { id: "10000000-0000-4000-8000-000000000001", parent_id: null, origin: "community_2029", target_type: "number", target_id: "358", status: "pending", deleted_at: null, thread_hidden_at: null, research_state: null, intent: "תצפית", author_name: "נועה", body: "רמז", reactions: {}, created_at: "2026-12-25T10:00:00Z" };
  const q = data => new Proxy({}, { get: (_, key) => key === "then" ? (res => res({ data, error: null })) : (...args) => { calls.push([key, ...args].join("|")); return q(data); } });
  const rows = await readOwnWaiting(NUMBER, { from: () => q([row, { ...row, id: "10000000-0000-4000-8000-000000000002", status: "approved" }]) }, "u1");
  assert.deepEqual(rows.map(r => [r.kind, r.waiting, r.likes]), [["רמז", true, 0]]);
  for (const filter of ["eq|author_user_id|u1", "eq|status|pending", "eq|target_type|number", "eq|target_id|358", "is|deleted_at|"]) assert.ok(calls.includes(filter), filter);
  assert.doesNotMatch(JSON.stringify(rows), /u1/);
  assert.deepEqual(await readOwnWaiting(NUMBER, { from: () => { throw new Error("must not read"); } }, null), [], "a guest reads nothing");
});

test("a draft comes back only to the same account on the same place, for a week, and an empty one is not kept", () => {
  const data = new Map(), store = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k) };
  const now = 1_800_000_000_000, fields = { ...emptyHereDraft(), body: "באמצע" };
  saveHereDraft("u1", NUMBER, "hint", fields, { store, now });
  assert.deepEqual(loadHereDraft("u1", NUMBER, { store, now }), { kind: "hint", fields });
  assert.equal(loadHereDraft("u2", NUMBER, { store, now }), null);
  assert.equal(loadHereDraft("u1", POST, { store, now }), null);
  assert.equal(loadHereDraft("u1", NUMBER, { store, now: now + 8 * 86400000 }), null); assert.equal(data.size, 0);
  saveHereDraft("u1", NUMBER, "gem", { ...emptyHereDraft(), method: "רגיל" }, { store, now }); assert.equal(data.size, 0);
  saveHereDraft("u1", NUMBER, "say", fields, { store, now }); clearHereDraft({ store }); assert.equal(data.size, 0);
});

test("every failure keeps the text and says so in plain words", () => {
  for (const message of ["rate_limited", "client_timeout", "AUTH_REQUIRED", "denied", "anything"]) assert.match(sendFailure({ message }), /נשאר כאן|מאוחר יותר/, message);
});

test("SOURCE: one writer, one reader, one removal; the tab is loaded on demand and shows no owner-only content", () => {
  const tab = read("src/components/experience2029/HereCommunity2029.jsx"), rules = read("src/lib/community/hereCommunity2029.js"), rail = read("src/components/experience2029/SurfaceContextRail2029.jsx");
  assert.match(tab, /addContribution\(/); assert.match(tab, /readPlaceRows\(/); assert.match(tab, /deleteCommunityMessage\(/); assert.match(tab, /uploadCommunityAttachment\(/); assert.match(tab, /<UnifiedCommentRoom2029/);
  assert.doesNotMatch(tab + rules, /\.insert\(|\.upsert\(|\.update\(|\)\.delete\(|createContext|dangerouslySetInnerHTML/);
  assert.deepEqual([...(tab + rules).matchAll(/\.rpc\("([a-z0-9_]+)"/g)].map(m => m[1]), ["toggle_contribution_reaction"]);
  assert.match(rail, /lazy\(\(\) => import\("\.\/HereCommunity2029\.jsx"\)\)/);
  assert.doesNotMatch(rail + read("src/components/experience2029/SystemFrame2029.jsx"), /^import [^\n]*(HereCommunity2029|hereCommunity2029)/m);
});

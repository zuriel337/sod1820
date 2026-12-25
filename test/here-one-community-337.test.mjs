// "כאן · קהילה אחת" (ZURIEL 25.12.2026, 337): the rules of taking part from any place. One record per addition, the place comes from the address, a private room gives no
// place, a place opens only together with its server guard, and nothing but the writer's own words and the named facts is sent.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HERE_KINDS, clearHereDraft, composeHere, emptyHereDraft, landedElsewhere, loadHereDraft, openKinds, placeHere, placeStillClosed, readOwnWaiting, saveHereDraft, sendFailure } from "../src/lib/community/hereCommunity2029.js";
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

test("as shipped: a number, a post and a topic take all seven kinds; a book and a journey are read only, an unknown place takes nothing", () => {
  for (const place of [NUMBER, POST, { type: "topic", id: "x" }]) assert.equal(openKinds(place).length, 7, place.type);
  for (const place of [{ type: "book", id: "x" }, { type: "journey", id: "x" }, { type: "life", id: "1" }, null]) assert.deepEqual(openKinds(place), []);
  for (const kind of ["say", "hint"]) assert.match(composeHere(kind, { body: "x" }, { place: { type: "book", id: "x" } }).error, /עוד לא נפתחה/);
});

test("a comment is one community row on its own place, with nothing else in it", () => {
  const { payload } = composeHere("say", { ...emptyHereDraft(), body: "  שלום  ", source: "לא נשלח", to: "לא נשלח" }, { place: POST, about: { expression: "משיח", method: "רגיל", value: 358 } });
  assert.deepEqual(payload, { intent: "תגובה", origin: "community_2029", body: "שלום", targetType: "post", targetId: "5144", gematriaClaim: null, imageUrl: null });
  assert.equal(composeHere("say", { body: "   " }, { place: POST }).field, "body");
  assert.match(composeHere("say", { body: "א".repeat(6001) }, { place: POST }).error, /ארוך מדי/);
});

test("in an open place all seven kinds become existing intents, and each asks only for what makes it checkable", () => {
  assert.deepEqual(openKinds(NUMBER).map(k => k.label), ["תגובה", "רמז", "גימטריה", "תובנה", "תמונה", "תיעוד", "קשר"]);
  const about = { expression: "משיח", method: "רגיל", value: 358 };
  const send = (kind, draft, extra) => composeHere(kind, { ...emptyHereDraft(), ...draft }, { place: NUMBER, about, ...extra });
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
  for (const kind of HERE_KINDS) if (kind.id !== "say" && kind.id !== "image") assert.equal(ROOM_KIND_LABEL[kind.intent] || kind.intent, kind.label, kind.id + " is named in the room as it was chosen");
});

test("the screen and the gateway share one table, and everything the screen composes is a shape the gateway admits once the place is open", () => {
  assert.equal(PLACE_WRITE, PLACE_RULES.write);
  const uid = "00000000-0000-4000-8000-000000000001", image = "https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/gallery/community/" + uid + "/10000000-0000-4000-8000-000000000009.jpg";
  const draft = { body: "מילים", phrase: "נחש", method: "רגיל", source: "מקור", credit: "דנה", when: "2026-12-24", to: "דוד" }, rules = { ...PLACE_RULES, write: { number: true } };
  for (const kind of HERE_KINDS) {
    const p = composeHere(kind.id, draft, { place: NUMBER, about: { expression: "משיח", method: "רגיל", value: 358 }, value: 358, image }).payload;
    const call = { p_intent: p.intent, p_origin: p.origin, p_body: p.body, p_target_type: p.targetType, p_target_id: p.targetId, p_parent_id: null, p_title: null, p_gematria_claim: p.gematriaClaim, p_author_name: null, p_image_url: p.imageUrl };
    assert.deepEqual(placeContributionDecision(call, uid, rules), { ok: true, route: "place", type: "number", id: "358" }, kind.id);
    assert.equal(placeContributionDecision(call, uid, PLACE_RULES).ok, true, kind.id + " is admitted as shipped");
    assert.equal(placeContributionDecision({ ...call, p_target_type: "book", p_target_id: "x" }, uid, PLACE_RULES).ok, false, kind.id + " is refused in a book");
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

test("a number whose page is not public yet is closed before the writing; no answer closes nothing, and other places are not asked", async () => {
  const says = answer => ({ calls: 0, rpc(name, args) { this.calls++; assert.deepEqual([name, args], ["is_number_indexable", { p_value: 358 }]); return answer(); } });
  assert.equal(await placeStillClosed(NUMBER, says(async () => ({ data: false, error: null }))), true);
  for (const open of [async () => ({ data: true, error: null }), async () => ({ data: null, error: null }), async () => ({ data: false, error: { code: "500" } }), async () => { throw new Error("offline"); }])
    assert.equal(await placeStillClosed(NUMBER, says(open)), false);
  const quiet = says(async () => ({ data: false })); for (const place of [POST, { type: "topic", id: "x" }, null]) assert.equal(await placeStillClosed(place, quiet), false); assert.equal(quiet.calls, 0);
});

test("the same words already standing in another place are reported; the same place or a missing answer says nothing", async () => {
  const at = answer => ({ from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => answer }) }) }) });
  assert.equal(await landedElsewhere("x", { type: "number", id: "358" }, at({ data: { target_type: "number", target_id: "878" }, error: null })), true);
  assert.equal(await landedElsewhere("x", { type: "number", id: "358" }, at({ data: { target_type: "number", target_id: "358" }, error: null })), false);
  for (const answer of [{ data: null, error: null }, { data: null, error: { message: "x" } }]) assert.equal(await landedElsewhere("x", { type: "number", id: "358" }, at(answer)), false);
  assert.equal(await landedElsewhere("x", { type: "number", id: "358" }, { from: () => { throw new Error("offline"); } }), false);
});

test("every failure keeps the text and says so in plain words", () => {
  for (const message of ["rate_limited", "client_timeout", "AUTH_REQUIRED", "denied", "anything"]) assert.match(sendFailure({ message }), /נשאר כאן|מאוחר יותר/, message);
});

test("SOURCE: one writer, one reader, one removal; the tab is loaded on demand and shows no owner-only content", () => {
  const tab = read("src/components/experience2029/HereCommunity2029.jsx"), rules = read("src/lib/community/hereCommunity2029.js"), rail = read("src/components/experience2029/SurfaceContextRail2029.jsx");
  assert.match(tab, /addContribution\(/); assert.match(tab, /readPlaceRows\(/); assert.match(tab, /deleteCommunityMessage\(/); assert.match(tab, /uploadCommunityAttachment\(/); assert.match(tab, /<UnifiedCommentRoom2029/);
  assert.doesNotMatch(tab + rules, /\.insert\(|\.upsert\(|\.update\(|\)\.delete\(|createContext|dangerouslySetInnerHTML/);
  assert.deepEqual([...(tab + rules).matchAll(/\.rpc\("([a-z0-9_]+)"/g)].map(m => m[1]), ["toggle_contribution_reaction", "is_number_indexable"]);
  assert.match(rail, /lazy\(\(\) => import\("\.\/HereCommunity2029\.jsx"\)\)/);
  assert.doesNotMatch(rail + read("src/components/experience2029/SystemFrame2029.jsx"), /^import [^\n]*(HereCommunity2029|hereCommunity2029)/m);
});

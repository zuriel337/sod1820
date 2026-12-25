import test from "node:test";
import assert from "node:assert/strict";
import { messageDoc2029, messageStreamItem2029, readStreamMessages2029, streamMessage2029, withMessageDocs2029 } from "../src/lib/research/streamMessages2029.js";
import { loadPublicRealityStream2029, realityStreamDatePresentation2029 } from "../src/lib/research/topicSourceContext.js";
import { treasuryCredit2029 } from "../src/lib/research/treasuryRecord2029.js";
import { loadWorldRealm2029 } from "../src/lib/research/worldRealm2029.js";
import { DRAW_787_PICTURE } from "../src/lib/research/timeDiscoveries2029.js";

const now = Date.parse("2026-12-24T12:00:00Z"), id = (n) => `58730c71-60ed-4cb6-8531-58cd8461bb0${n}`;
const file = (n) => `https://linswmnnkjxvweumprav.supabase.co/storage/v1/object/public/media/sod1820/${n}.jpg`;
const row = (n, extra = {}) => ({ id: id(n), text: "*787 = תשפ\"ז*\nסך הפרסים 243,600\nגמר = 243  שקר = 600\nמאת: יעקב בן", image_url: file(n), channel: "or-geula", status: "live",
  page_only: false, expires_at: null, created_at: "2026-12-23T17:36:00+00:00", link_url: null, group_source_intake_public: false, ...extra });

test("a public post with a picture and written gematria is a hint of the stream, whole text beside it, numbers only as written", () => {
  const one = streamMessage2029(row(1), { now });
  assert.deepEqual(one.values, [787, 243, 600]);
  assert.deepEqual(one.text.split("\n"), ["787 = תשפ\"ז", "סך הפרסים 243,600", "גמר = 243", "שקר = 600", "מאת: יעקב בן"]); assert.doesNotMatch(one.text, /\*/);
  const doc = messageDoc2029(one);
  assert.deepEqual([doc.primaries, doc.ref, doc.galleries, doc.date.iso], [[787], `channel_updates:${id(1)}`, [], "2026-12-23"]);
  assert.match(doc.date.basis, /פורסם באור הגאולה/);
  assert.equal(treasuryCredit2029(doc, null).name, "יעקב בן");
  assert.deepEqual(doc.tags, []); assert.deepEqual(messageDoc2029(streamMessage2029(row(1, { topics: ["לוטו"] }), { now })).tags, ["לוטו"]); // the tag kept on the post itself
});

test("a picture without words, words without gematria, a group member's message, a hidden or an expired one never enter", () => {
  for (const extra of [{ text: "📷 עדכון" }, { text: "" }, { text: "בוקר טוב לכולם" }, { image_url: null }, { channel: "gilui-yomi" }, { group_source_intake_public: true },
    { status: "hidden" }, { page_only: true }, { expires_at: "2026-12-24T11:00:00Z" }]) assert.equal(streamMessage2029(row(1, extra), { now }), null, JSON.stringify(extra));
});

test("a member's phone, mail and invite link never reach the stream", () => {
  const { text } = streamMessage2029(row(1, { text: "דוד = 14\nרחל | 054-331-2721\na@b.co\nhttps://chat.whatsapp.com/FaI8Nq95NMrCvZheSrW6Ql" }), { now });
  assert.doesNotMatch(text, /054|a@b|whatsapp/); assert.match(text, /^דוד = 14$/mu);
});

test("the same file or the same words already kept in the stream stay one document", () => {
  const one = streamMessage2029(row(1), { now }), two = streamMessage2029(row(2), { now });
  const kept = { url: file(1), description: "אחר", arrived: null };
  assert.equal(withMessageDocs2029([kept], [one]).length, 1);
  assert.equal(withMessageDocs2029([{ url: "https://x.test/other.jpg", description: `<p>${row(1).text}</p>`.replace(/<[^>]*>/g, "") }], [two]).length, 1);
  assert.equal(withMessageDocs2029([], [one]).length, 1);
});

const client = (answers) => ({ from: (table) => new Proxy({}, { get: (_, key, self) => (key === "then" ? (ok, no) => Promise.resolve(answers[table] || { data: [], error: null }).then(ok, no) : () => self) }) });

test("the home stream and the World show it by arrival; a failed read leaves the rest of the stream", async () => {
  const listMessages = async () => (await readStreamMessages2029(client({ channel_updates: { data: [row(1)], error: null } }), { now })).map(messageStreamItem2029);
  const stream = await loadPublicRealityStream2029({ listHints: async () => [], fetchSourceContext: async () => ({ items: [] }), listMessages });
  assert.equal(stream.items[0].streamHref, DRAW_787_PICTURE.stream.replace(/bbc8$/, "bb01"));
  assert.match(stream.items[0].legacyPlacement.originalCaption, /גמר = 243/);
  assert.equal(realityStreamDatePresentation2029(stream.items[0]).kind, "נוסף לזרם");
  assert.deepEqual((await loadPublicRealityStream2029({ listHints: async () => [], fetchSourceContext: async () => ({ items: [] }), listMessages: async () => { throw Error("down"); } })).items, []);
  const realm = await loadWorldRealm2029({ client: client({ channel_updates: { data: [row(1)], error: null } }) });
  assert.equal(realm.docs[0].id, id(1));
  const down = await loadWorldRealm2029({ client: client({ channel_updates: { data: null, error: { message: "down" } } }) });
  assert.deepEqual(down.docs, []);
});

test("in the document only the written gematria counts: a sum of money or the site's address is not a research number", async () => {
  const { treasuryNumbers2029 } = await import("../src/lib/research/treasuryNumbers2029.js");
  const doc = messageDoc2029(streamMessage2029(row(1, { text: "המספר היומי\n" + row(1).text + "\nSod1820.co.il" }), { now })), numbers = treasuryNumbers2029(doc);
  assert.equal(doc.name, "המספר היומי");
  assert.deepEqual([numbers.primary.value, numbers.related.map((one) => one.value), numbers.mentions], [787, [243, 600], []]);
});

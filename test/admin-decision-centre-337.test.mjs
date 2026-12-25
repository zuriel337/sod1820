// The one centre of messages and approvals (ZURIEL 25.12.2026, 337): the rules, with no network. An exact figure per type, a source that was not read is unknown and never zero,
// one meaning is one decision, the front and the centre say one number, and every decision goes to the existing writer of its own domain.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DECISION_TYPES, FAULT_WORDS, TYPE_SOURCES, WAITING_TYPES, approvable, approveComments, buildCentre, contributionItem, decide, decisionReaders, hintItem, issueItem, messageItem, orderItems, siteHref, systemItem } from "../src/lib/admin2029/decisionCentre2029.js";
import { placeApprovalRow } from "../src/lib/admin2029/placeApprovals2029.js";
import { frontTiles, pendingApprovals, systemSubjects } from "../src/lib/admin2029/adminFront2029.js";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const ok = data => ({ ok: true, data }), broken = { ok: false, error: new Error("unavailable") };
const id = n => `10000000-0000-4000-8000-00000000000${n}`;
const raw = { origin: "community_2029", status: "pending", deleted_at: null, thread_hidden_at: null, title: null, image_url: null, gematria_claim: null, intent: "תגובה", target_type: "number", target_id: "358", author_name: "נועה", body: "ראיתי את המספר", created_at: "2026-12-20T10:00:00Z" };
const letter = (n, over = {}) => ({ id: n, name: `פונה ${n}`, email: `w${n}@example.invalid`, subject: "שאלה", message: "טקסט\n\n[path=/number/358]", read: false, created_at: `2026-12-${10 + n}T10:00:00Z`, ...over });
const suggestion = (n, over = {}) => ({ id: n, status: "pending", detector: "dependency_upgrade_radar", category: "platform", title: "עדכון vite זמין: 8.0.0 → 8.4.4", reason: "גרסה חדשה", created_at: `2026-12-${10 + n}T10:00:00Z`, ...over });
const full = () => ({
  messages: ok({ rows: [letter(1), letter(2, { message: "הדף לא נפתח לי" }), letter(3, { read: true })], unread: 4, total: 17 }), issues: ok([{ id: "i1", detail: "הכפתור לא מגיב", meta: { path: "/code", auth: "guest" }, created_at: "2026-12-24T10:00:00Z" }]),
  reports: ok([]), contributions: ok({ rows: [placeApprovalRow({ ...raw, id: id(1) }), placeApprovalRow({ ...raw, id: id(2), intent: "תצפית" })], posts: {} }), held: ok([]), hints: ok([{ id: "h1", number: 337, description: "רמז", image_url: "https://example.invalid/a.jpg", created_at: "2026-12-01T10:00:00Z" }]),
  ciphers: ok([]), command: ok({ counters: { recommendations_pending: 5, zuriel_definitions: 0, hints_pending: 1, journey_drafts: 801 }, recommendations: [{ id: 9, type: "write_article", target_entity: "312", reason: "ביקוש", evidence: {} }] }),
  suggestions: ok([suggestion(1), suggestion(2), suggestion(3, { detector: "runtime_error_incident", title: "תקלה" })]), mail: ok({ rows: [], unread: 140, total: 157, closed: true }), imported: ok({ rows: [], total: 685, closed: true }),
});

test("an exact figure for every type, and the sum is exactly what waits", () => {
  const centre = buildCentre(full()), value = type => centre.counts[type].value;
  assert.deepEqual(WAITING_TYPES.map(row => row.id), ["faults", "messages", "comments", "contributions", "hints", "ciphers", "recommendations"], "the kinds that were asked for, kept apart");
  assert.equal(value("faults"), 2, "one letter that speaks of a fault and one report of the form"); assert.equal(value("messages"), 3, "one shown and two the server counted beyond the page");
  assert.equal(value("comments"), 1); assert.equal(value("contributions"), 1, "a comment and a research contribution are never one figure"); assert.equal(value("hints"), 1); assert.equal(value("ciphers"), 0); assert.equal(value("recommendations"), 7, "one of Metatron's five was loaded, and two subjects of the detectors");
  assert.equal(value("mail"), 140); assert.equal(centre.total, 15, "mail, old imports and automatic drafts are beside the sum"); assert.deepEqual(centre.boxes.messages, { unread: 4, total: 17 });
  assert.equal(centre.imported.total, 685);
});

test("a source that was not read is unknown: never a zero, and never part of a sum", () => {
  const centre = buildCentre({ ...full(), hints: broken });
  assert.equal(centre.counts.hints.value, null); assert.equal(centre.total, null); assert.deepEqual(centre.failed, ["hints"]); assert.equal(centre.counts.messages.value, 3, "the others are still exact");
  for (const { id: type } of DECISION_TYPES) assert.ok(TYPE_SOURCES[type].length, type);
});

test("the front and the centre say one number", () => {
  const sources = full(), centre = buildCentre(sources), command = sources.command.data, places = sources.contributions.data.rows;
  const front = pendingApprovals(command, sources.suggestions.data, places, { reports: 1, ciphers: 0 });
  assert.equal(front.total + sources.messages.data.unread, centre.total);
  const partial = frontTiles({ today: "2026-12-25", command: { ok: true, data: command }, suggestions: { ok: true, data: [] }, places: { ok: false }, desk: { ok: true, data: { reports: 0, ciphers: 0 } } }).find(row => row.id === "approvals");
  assert.match(partial.note, /חלק מהמקורות לא נקראו/, "a sum that is not whole says so");
});

test("a letter: whose words, from where, and a direct link; a fault is recognised by the site's own words", () => {
  const row = messageItem(letter(1)); assert.equal(row.text, "טקסט", "the technical line stays out of the text"); assert.equal(row.href, "/number/358"); assert.equal(row.contact, "w1@example.invalid"); assert.deepEqual(row.actions.map(a => a.id), ["read"]);
  assert.equal(messageItem(letter(2, { email: "no-reply@sod1820.co.il" })).contact, null, "an address that belongs to nobody is not offered for a reply");
  const words = /const ISSUE_RE = (\/.*\/i);/.exec(read("src/components/ContactGateway.jsx")); assert.equal(String(FAULT_WORDS), words[1], "one list of words for the form and for the centre");
  assert.equal(messageItem(letter(2, { message: "הדף לא נפתח" })).type, "faults"); assert.equal(issueItem({ id: "i", detail: "x", meta: {}, created_at: null }).actions.length, 0, "nothing is offered that the server cannot remember");
  for (const outside of ["https://example.com/a", "javascript:alert(1)", "//example.com/a", ""]) assert.equal(siteHref(outside), null, outside);
  assert.equal(siteHref("https://sod1820.co.il/post/a?b=1#c"), "/post/a?b=1#c");
});

test("a contribution: a post by its name, a private message is never published, a held message has its own path", () => {
  const post = placeApprovalRow({ ...raw, id: id(3), target_type: "post", target_id: "5144" }), shown = contributionItem(post, { posts: { 5144: { slug: "abc", title: "שם הפוסט" } } });
  assert.equal(shown.href, "/post/abc"); assert.equal(shown.where, "פוסט: שם הפוסט"); assert.deepEqual(shown.actions.map(a => a.id), ["approve", "hide"]);
  const direct = contributionItem(placeApprovalRow({ ...raw, id: id(4), origin: "whatsapp_dm", target_type: null, target_id: null })); assert.deepEqual(direct.actions.map(a => a.id), ["hide"]);
  assert.deepEqual(contributionItem(post, { heldKnown: false }).actions, [], "while it is not known whether a message is held, there is no decision here");
  assert.deepEqual(hintItem({ id: "h", number: 5789, description: "x" }).actions.map(a => a.id), ["reject"], "the server approves a hint only with an image, so approval is not offered without one");
});

test("the main row carries no technical name; it waits in the advanced details", () => {
  const [group] = systemSubjects([suggestion(1, { detector: "capacity_growth_guard", title: "CAPACITY_WARNING", reason: "DB 2447 MB > 1400 MiB. No automatic cleanup." })]), row = systemItem(group);
  assert.doesNotMatch([row.title, row.text, row.kind, row.author, row.note].join(" "), /[A-Z]{2,}_|capacity_growth|system_suggestions|MiB/); assert.ok(row.tech.some(([, text]) => /2447/.test(String(text))), "the detector's own words are kept");
  const screen = read("src/components/admin2029/AdminGateInbox2029.jsx").replace(/\/\/.*$/gm, ""), gate = read("src/pages/AdminCenter2029Page.jsx");
  assert.doesNotMatch(screen, /_law\b/); assert.match(gate, /פרטים מתקדמים: כל היכולות/);
});

test("a fault report says who sent it: a guest, a signed-in reader or an administrator", () => {
  const who = reporter => issueItem({ id: 1, detail: "x", target: null, meta: {}, reporter, created_at: "2026-12-24T10:00:00Z" }).author;
  assert.deepEqual([who("registered"), who("admin"), who("anonymous"), who(undefined)], ["משתמש רשום", "מנהל", "אורח", "אורח"]);
});

test("every decision has its words on the button itself, where the capability guard reads them", () => {
  const words = new Set([...read("src/lib/admin2029/decisionCentre2029.js").matchAll(/action\("\w+", "(\w+)"/g)].map(found => found[1]));
  const button = read("src/components/admin2029/AdminGateInbox2029.jsx").match(/כן, למחוק" : \(\{([\s\S]*?)\}\)\[chosen\.word\]/)[1], written = new Set([...button.matchAll(/(\w+): "[^"]+"/g)].map(found => found[1]));
  assert.ok(words.size >= 12); assert.deepEqual([...words].sort(), [...written].sort());
});

test("order: urgent first and whoever waited longest, or by type, or by date", () => {
  const { items } = buildCentre(full()), open = items.filter(row => !row.read);
  const byUrgency = orderItems(open); assert.deepEqual(byUrgency.map(group => group.id), ["urgent", "person", "calm"]); assert.equal(byUrgency[1].items[0].type, "hints", "the oldest person first");
  assert.deepEqual(orderItems(open, "type").map(group => group.id), ["faults", "messages", "comments", "contributions", "hints", "recommendations"]);
  const dated = orderItems(open, "new")[0].items.map(row => Date.parse(row.at || "") || 0); assert.deepEqual(dated, [...dated].sort((a, b) => b - a));
});

test("each decision goes to the existing writer of its domain, and a refusal is an error", async () => {
  const calls = [], log = name => async (...args) => { calls.push([name, ...args]); return name.startsWith("hint") ? { ok: true } : true; };
  const writers = { setMessageRead: log("message"), setMailRead: log("mail"), approveContribution: log("approve"), publishComment: log("publish"), hideContribution: log("hide"), reviewHeld: log("held"), approveHint: log("hint-yes"), rejectHint: log("hint-no"), moderateMatrix: log("cipher"), reviewRecommendation: log("advice"), decideSuggestion: log("system"), resolveReport: log("report") };
  const place = placeApprovalRow({ ...raw, id: id(5), intent: "תצפית" }), comment = placeApprovalRow({ ...raw, id: id(8) });
  await decide(messageItem(letter(1)), "read", writers); await decide(contributionItem(place), "approve", writers); await decide(contributionItem(place), "hide", writers);
  await decide(contributionItem(place, { held: { held: true, path: [id(5)] } }), "approve", writers); await decide(hintItem({ id: "h1", number: 7, description: "x" }), "reject", writers);
  assert.deepEqual(calls, [["message", 1, true], ["approve", id(5)], ["hide", id(5)], ["held", id(5), "approve"], ["hint-no", "h1"]]);
  calls.length = 0; await decide(contributionItem(comment), "approve", writers); await decide(contributionItem(comment), "hide", writers);
  assert.deepEqual(calls, [["publish", id(8)], ["hide", id(8)]], "a comment is published in its place and is not linked to the tree");
  await assert.rejects(decide(contributionItem(placeApprovalRow({ ...raw, id: id(6), origin: "whatsapp_dm" })), "approve", writers), /אינה זמינה/, "a decision that is not offered cannot be made");
  await assert.rejects(decide(hintItem({ id: "h2", number: 7, description: "x", image_url: "https://example.invalid/a.jpg" }), "approve", { ...writers, approveHint: async () => ({ ok: false, error: "no_image" }) }), /אין תמונה/);
  // One meaning, one decision; an accepted update opens one record on the server, so the older rows are set aside.
  const [group] = systemSubjects([suggestion(1), suggestion(2)]); calls.length = 0; await decide(systemItem(group), "accepted", writers);
  assert.deepEqual(calls.map(([, one, status]) => [one, status]), [[2, "accepted"], [1, "later"]]);
});

test("reading: the mailbox answers with the server's exact figures, and a failed read is an error", async () => {
  const table = count => { const t = { then: (yes, no) => Promise.resolve(count === null ? { data: null, count: null, error: { message: "x" } } : { data: [{ id: 1, read: false }], count, error: null }).then(yes, no) }; for (const m of ["select", "eq", "order", "range"]) t[m] = () => t; return t; };
  let asked = 0; const box = await decisionReaders({ from: () => table(asked++ ? 157 : 140) }).mail(); assert.deepEqual([box.unread, box.total, box.closed, box.rows.length], [140, 157, true, 0]);
  await assert.rejects(decisionReaders({ from: () => table(null) }).messages());
});

test("all the comments in one decision: comments only, one by one, and a refusal says how many were saved", async () => {
  const row = (n, over = {}) => contributionItem(placeApprovalRow({ ...raw, id: id(n), ...over })), research = row(3, { intent: "חידוש" }), direct = row(4, { origin: "whatsapp_dm", intent: "מקור", target_type: null, target_id: null });
  const rows = [row(1), row(2), research, direct, contributionItem(placeApprovalRow({ ...raw, id: id(5) }), { heldKnown: false })], done = [], steps = [];
  assert.deepEqual(approvable(rows).map(one => one.ref.id), [id(1), id(2)], "research, a private message and a comment that may be held are left for a decision of their own"); assert.equal(research.type, "contributions");
  assert.equal(await approveComments(rows, { publishComment: async one => done.push(one) }, (n, all) => steps.push([n, all])), 2); assert.deepEqual(done, [id(1), id(2)]); assert.deepEqual(steps, [[1, 2], [2, 2]]);
  let calls = 0; await assert.rejects(approveComments(rows, { publishComment: async () => { if (calls++) throw new Error("permission denied"); } }), /פורסמו 1 מתוך 2\. permission denied/);
  assert.equal(placeApprovalRow({ ...raw, id: id(6), origin: "openweb" }).comment, false, "the old imports keep their own quiet list and their own path");
});

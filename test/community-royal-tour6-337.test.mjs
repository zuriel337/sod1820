// Royal Community tour v6 (337, 24.12.2026): one stream, two looks, real threads. A thread exists only where the source proved a reply link;
// every message passes its own admission; nothing here invents a reply, a reader, a store or a research status.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import snapshot from "../src/lib/community/communityStreamSnapshot2029.json" with { type: "json" };
import { tourEntries } from "../src/lib/community/communityRoyalTour2029.js";
import { MODES6, DEFAULT_MODE6, isMode6, ROOMS6, stripQuotedReply, cleanSubject, admitMail, admitChat, fromEntry, buildUnits, replyTrace, streamWindow6, byDay6, writersOf6 } from "../src/lib/community/communityRoyalTour6.js";
import { numbersInText, findingLine } from "../src/lib/community/communityRoyalTour6Findings.js";
import { replyMode, submitReply } from "../src/lib/community/communityRoyalTour6Reply.js";
import { liveStreamMessage } from "../src/lib/community/communityRoyalTour6Live.js";
import { dayKey } from "../src/lib/community/communityRoyal2029.js";

const read = f => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const norm = r => ({ id: r.id, parentId: r.parent_id, authorName: r.author_name || "חבר הקהילה", body: r.body, origin: r.origin, createdAt: r.created_at, isDeleted: r.is_deleted === true });
const mail = (id, extra = {}) => ({ id, subject: "נושא", body: "טקסט " + id, created_at: `2026-12-0${id % 9 + 1}T10:00:00Z`, contributor_slug: "writer-a", contributor_name: "כותב א", category: null, parent_id: null,
  thread_key: null, proof_basis: "verified_webhook", forwarded_by_name: null, ...extra });
const tkey = "a".repeat(32);

test("the stream has a royal look and a chat look, the royal one first", () => {
  assert.deepEqual(MODES6.map(m => m.id), ["stream", "chat"]);
  assert.equal(DEFAULT_MODE6, "stream");
  assert.ok(isMode6("chat") && !isMode6("tree"));
  assert.deepEqual(ROOMS6.map(r => r[0]), ["front", "square", "depth"]);
});

test("a mail's quoted history is the thread itself: cut at the attribution line, nothing invented", () => {
  const body = "תשובה שלי\n\nבתאריך יום ה׳, 12 בנוב׳ 2026, 22:44, מאת X <[דוא״ל]>:\n> הודעה קודמת\n> עוד שורה";
  assert.equal(stripQuotedReply(body), "תשובה שלי");
  assert.equal(stripQuotedReply("שורה\n> ציטוט"), "שורה");
  assert.equal(stripQuotedReply("> רק ציטוט"), "> רק ציטוט");     // nothing of its own: the text stays as it was
  assert.equal(stripQuotedReply("בלי ציטוט"), "בלי ציטוט");
  assert.equal(cleanSubject("Re: Fwd: שלום"), "שלום");
  assert.equal(cleanSubject("השב: שלום"), "שלום");
});

test("each mail is admitted on its own: a system writer, an unknown basis, an empty message are absent", () => {
  assert.ok(admitMail(mail(1)));
  assert.equal(admitMail(mail(2, { contributor_slug: "r-b6ce542a2b0747498aba532c886f6de7" })), null);
  assert.equal(admitMail(mail(3, { proof_basis: "unverified" })), null);
  assert.equal(admitMail(mail(4, { body: "", subject: "" })), null);
  assert.equal(admitMail(mail("x")), null);
});

test("a thread follows the server's thread key or a proven parent, in the order of arrival", () => {
  const rows = [mail(1, { thread_key: tkey }), mail(2, { thread_key: tkey, parent_id: 1 }), mail(3, { thread_key: tkey, parent_id: 2 }), mail(4)].map(admitMail);
  const units = buildUnits(rows);
  const t = units.find(u => u.thread);
  assert.equal(t.count, 3);
  assert.deepEqual(t.msgs.map(x => x.msg.sourceRef), ["inbound_emails:1", "inbound_emails:2", "inbound_emails:3"]);
  assert.equal(t.msgs[0].replyTo, null);
  assert.equal(t.msgs[1].replyTo.sourceRef, "inbound_emails:1");
  assert.equal(t.msgs[2].replyTo.sourceRef, "inbound_emails:2");
  assert.equal(units.find(u => !u.thread).count, 1);
});

test("a message that does not pass admission is not in the thread, is not counted, and no reply claims it", () => {
  const rows = [mail(1, { thread_key: tkey }), mail(2, { thread_key: tkey, parent_id: 1, contributor_slug: "r-b6ce542a2b0747498aba532c886f6de7", body: "אסור" }), mail(3, { thread_key: tkey, parent_id: 2 })].map(admitMail);
  const [t] = buildUnits(rows);
  assert.equal(t.count, 2);
  assert.ok(!JSON.stringify(t).includes("אסור"));
  assert.equal(t.msgs[1].replyTo, null);               // its parent was not admitted: no reply link is drawn
  assert.equal(replyTrace(null), null);
});

test("without a thread key only a parent that is present links; a missing parent never becomes a reply", () => {
  const rows = [mail(1), mail(2, { parent_id: 1 }), mail(3, { parent_id: 99 })].map(admitMail);
  const units = buildUnits(rows);
  assert.equal(units.length, 2);
  const pair = units.find(u => u.thread), orphan = units.find(u => !u.thread);
  assert.equal(pair.count, 2);
  assert.equal(orphan.msgs[0].replyTo, null);
});

test("community messages thread through parent_id, and a deleted or empty one is not admitted", () => {
  const c = (id, parent, extra = {}) => ({ id: String(id), parent_id: parent == null ? null : String(parent), author_name: "כותב", body: "גוף " + id, origin: "community_2029", created_at: `2026-12-1${id}T10:00:00Z`, is_deleted: false, ...extra });
  const rows = [c(1, null), c(2, 1), c(3, 2), c(4, 1, { is_deleted: true }), c(5, 1, { body: "" }), c(6, 1, { origin: "other" })].map(r => admitChat(r, norm));
  assert.equal(rows.filter(Boolean).length, 3);
  const [t] = buildUnits(rows.filter(Boolean));
  assert.equal(t.count, 3);
  assert.equal(t.msgs[2].replyTo.sourceRef, "2");
});

test("a mail thread and a community thread never merge, even when ids look alike", () => {
  const m = admitMail(mail(7)), c = admitChat({ id: "inbound_emails:7", parent_id: null, author_name: "א", body: "ב", origin: "community_2029", created_at: "2026-12-05T10:00:00Z" }, norm);
  assert.equal(buildUnits([m, c]).length, 2);
});

test("a WhatsApp group message has no reply link in the database, so it is always a single message", () => {
  const groups = tourEntries().filter(e => /^grp:/.test(e.id)).map(fromEntry);
  assert.ok(groups.length > 5);
  const units = buildUnits(groups);
  assert.equal(units.length, groups.length);
  assert.ok(units.every(u => !u.thread));
});

test("the real frozen readers' rows: all are admitted, threads exist, order is by last turn, no owner name anywhere", () => {
  const mails = snapshot.mail.map(admitMail), chats = [...snapshot.chat, ...snapshot.chatReplies].map(r => admitChat(r, norm));
  assert.equal(mails.filter(Boolean).length, snapshot.mail.length);
  assert.ok(chats.filter(Boolean).length >= 90);
  const units = buildUnits([...mails, ...chats].filter(Boolean));
  assert.ok(units.filter(u => u.thread && u.source === "mail").length >= 8);
  assert.ok(units.filter(u => u.thread && u.source === "chat").length >= 8);
  for (let i = 1; i < units.length; i++) assert.ok(Date.parse(units[i - 1].lastAt) >= Date.parse(units[i].lastAt));
  for (const u of units) for (const x of u.msgs) assert.ok(x.msg.at <= u.lastAt && x.msg.at >= u.first.at);
  const text = JSON.stringify(units.map(u => u.msgs.map(x => [x.msg.body, x.msg.writer, x.msg.subject])));
  assert.doesNotMatch(text, /zuriel|צוריאל|yosi\s*viner|יוסי\s*וינר|@[\w-]+\.\w+/i);
  assert.doesNotMatch(text, /^\s*>/m);
});

test("the stream shows the head and the latest turns; the whole thread opens separately", () => {
  const rows = Array.from({ length: 6 }, (_, i) => mail(i + 1, { thread_key: tkey, parent_id: i ? i : null })).map(admitMail);
  const [t] = buildUnits(rows);
  const w = streamWindow6(t);
  assert.equal(w.head.length, 1);
  assert.equal(w.tail.length, 2);
  assert.equal(w.gap, 3);
  assert.equal(w.head.length + w.gap + w.tail.length, t.count);
  assert.deepEqual(streamWindow6(buildUnits([admitMail(mail(9))])[0]).tail, []);
  const small = buildUnits(rows.slice(0, 3))[0];
  assert.equal(streamWindow6(small).gap, 0);
});

test("days follow the last turn of a conversation; the writers list counts these messages only", () => {
  const rows = [mail(1, { thread_key: tkey }), mail(2, { thread_key: tkey, parent_id: 1, created_at: "2026-12-20T10:00:00Z", contributor_slug: "writer-b", contributor_name: "כותב ב" })].map(admitMail);
  const units = buildUnits(rows);
  const days = byDay6(units, dayKey);
  assert.equal(days.length, 1);
  assert.equal(days[0].list[0].lastAt, "2026-12-20T10:00:00.000Z");
  const w = writersOf6(units);
  assert.deepEqual(w.map(x => x.n), [1, 1]);
});

test("findings appear in the conversation as one line per number, from the public snapshot only", () => {
  assert.deepEqual(numbersInText("358 ו-1237, אבל לא a123 ולא 1.5"), [358, 1237]);
  const l = findingLine(1237);
  assert.ok(l && l.total > 0 && l.approved >= 0 && l.approved <= l.total);
  assert.equal(findingLine(999999), null);
});

test("the view reuses the one message component and adds no reader, store, write or research verdict", () => {
  const files = ["src/components/community2029/RoyalT6Front2029.jsx", "src/components/community2029/RoyalT6Parts2029.jsx", "src/components/community2029/RoyalT6Thread2029.jsx", "src/lib/community/communityRoyalTour6.js", "src/lib/community/communityRoyalTour6Findings.js", "src/lib/community/communityRoyalTour6Live.js"].map(read);
  const [view, parts, thread, lib, , liveLib] = files;
  const fl = read("src/lib/community/communityRoyalTour6Findings.js");
  const tour = read("src/components/community2029/CommunityRoyalTour6.jsx");
  assert.match(parts, /import \{ LiveMessage \} from "\.\/CommunityLive2029\.jsx"/);
  assert.match(view, /showSitePublications\(params\)/);
  assert.match(view, /MODES6\.map/);
  const rooms = read("src/components/community2029/RoyalT6ReviewRooms2029.jsx");
  assert.match(rooms, /<WeekClock quiet \/>/);
  assert.match(rooms, /HallSquare/);
  assert.match(rooms, /נתוני הדגמה/);
  assert.match(tour, /ReviewRooms/);
  assert.match(thread, /role="dialog"/);
  assert.match(thread, /Escape/);
  for (const src of files) {
    assert.doesNotMatch(src, /fetch\(|supabase|createContext|localStorage|sessionStorage|\.rpc\(|insert\(|update\(/i);
    assert.doesNotMatch(src, /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
  }
  assert.doesNotMatch(lib + parts + view, /sealed|findingKey|claimUid|researchState/);
  assert.doesNotMatch(read("src/components/community2029/communityRoyalTour6.css"), /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
  assert.match(fl, /communityFindingsList2029/);
});

test("the live stream: its own lazy chunk at ?view=stream in every build, no frozen data, the classic chat stays the default", () => {
  const page = read("src/pages/Community2029Page.jsx"), live = read("src/components/community2029/CommunityRoyalStream6.jsx"), hook = read("src/components/community2029/RoyalT6Live2029.jsx");
  assert.match(page, /CommunityRoyalStream6 = React\.lazy\(\(\) => import\("\.\.\/components\/community2029\/CommunityRoyalStream6\.jsx"\)\)/);
  assert.match(page, /!Design && params\.get\("view"\) === "stream"/);
  assert.match(page, /CommunityChatTransition2029Page/);                                   // the classic chat is still the default
  for (const src of [live, hook, read("src/components/community2029/RoyalT6Front2029.jsx"), read("src/lib/community/communityRoyalTour6Live.js")]) {
    assert.doesNotMatch(src, /Snapshot2029|communityRoyalTour2029\.js"|tourEntries|RoyalTourFindings|WeekClock/);   // nothing frozen or review-only rides into the live chunk
  }
  assert.doesNotMatch(live, /findings=/);                                                   // the findings line is review-only
  assert.match(hook, /loadStreamPage/);
  assert.match(hook, /fetchCommunityArchivePage/);
  assert.doesNotMatch(hook, /\.rpc\(|\.from\(|supabase/);                              // no reader of its own
});

test("live rows: a mail, a group message and a channel update become single admitted messages; a finding or an unproved row does not", () => {
  const base = { arrivalAt: "2026-12-05T10:00:00Z", fullText: "טקסט", creator: "כותב" };
  const mailRow = { ...base, sourceKind: "mail_message", sourceRef: "inbound_emails:12", parentRef: "inbound_emails:11", threadKey: "k".repeat(32), publicState: "community_mail_proven", subject: "Re: נושא", creatorSlug: "a" };
  const m = liveStreamMessage(mailRow);
  assert.equal(m.source, "mail"); assert.equal(m.subject, "נושא"); assert.equal(m.parentRef, "inbound_emails:11"); assert.equal(m.threadKey, "k".repeat(32));
  assert.equal(liveStreamMessage({ ...mailRow, publicState: "x" }), null);
  assert.equal(liveStreamMessage({ ...mailRow, sourceRef: "inbound_emails:abc" }), null);
  const g = liveStreamMessage({ ...base, sourceKind: "group_message", id: "group:1", sourceRef: "channel_updates:1", sourceGroup: { key: "torat-haremez" }, sourceGroupLabel: "תורת הרמז", media: { kind: "image", url: "https://x/y.jpg" } });
  assert.equal(g.source, "torat-haremez"); assert.equal(g.parentRef, null); assert.equal(g.threadKey, null); assert.equal(g.chatRow.media.kind, "image");
  assert.equal(liveStreamMessage({ ...base, sourceKind: "group_message", id: "group:2", fullText: "", media: null }), null);
  assert.equal(liveStreamMessage({ ...base, sourceKind: "world_finding" }), null);
  assert.equal(liveStreamMessage({ ...mailRow, arrivalAt: "no" }), null);
  assert.equal(liveStreamMessage({ ...base, sourceKind: "group_message", id: "g", creator: "צוריאל", fullText: "שלום" }).writer, "מערכת כי לה׳ המלוכה");   // the owner's name is never shown
  const units = buildUnits([m, liveStreamMessage({ ...mailRow, sourceRef: "inbound_emails:11", parentRef: null }), g].filter(Boolean));
  assert.equal(units.filter(u => u.thread).length, 1);
  assert.equal(units.find(u => u.source === "torat-haremez").thread, false);
});

test("the route is gated: tour6 exists only in the owner-review build", () => {
  const page = read("src/pages/Community2029Page.jsx");
  assert.match(page, /CommunityRoyalTour6 = import\.meta\.env\.VITE_ROYAL_HERE_REVIEW === "owner-only"/);
  assert.match(page, /tour6: CommunityRoyalTour6/);
});

test("the reply button follows the chat's own rules: lock, sign-in, verification, own words, length", () => {
  assert.equal(replyMode({ locked: true, user: { id: "u" }, verified: true }), "preview");     // the read-only review build never writes
  assert.equal(replyMode({ locked: false, loading: true }), "wait");
  assert.equal(replyMode({ locked: false }), "guest");
  assert.equal(replyMode({ locked: false, user: { id: "u", is_anonymous: true }, verified: true }), "guest");
  assert.equal(replyMode({ locked: false, user: { id: "u" }, verified: false }), "unverified");
  assert.equal(replyMode({ locked: false, user: { id: "u" }, verified: true }), "live");
  assert.equal(replyMode(), "preview");
});

test("submitReply: a draft in the preview, a publish only for a live member, nothing lost on failure", async () => {
  const calls = [];
  const publish = async x => { calls.push(x); };
  const base = { body: " שלום ", plainLength: 4, parentId: "p1", authorName: "כותב", publish };
  assert.equal((await submitReply({ ...base, mode: "preview" })).kind, "draft");
  assert.equal(calls.length, 0);                                                              // the preview never calls the publisher
  for (const mode of ["guest", "wait", "unverified"]) assert.equal((await submitReply({ ...base, mode })).kind, "blocked");
  assert.equal(calls.length, 0);
  const ok = await submitReply({ ...base, mode: "live" });
  assert.equal(ok.kind, "published");
  assert.deepEqual(calls, [{ body: "שלום", parentId: "p1", authorName: "כותב" }]);           // the chat's publisher gets the same three fields
  assert.equal(ok.row.parentId, "p1");
  assert.equal(ok.row.published, true);
  assert.equal((await submitReply({ ...base, mode: "live", publish: async () => { throw new Error("x"); } })).kind, "failed");
  assert.equal((await submitReply({ ...base, mode: "live", plainLength: 0 })).reason, "empty");
  assert.equal((await submitReply({ ...base, mode: "live", plainLength: 1501 })).reason, "too_long");
  assert.equal((await submitReply({ ...base, mode: "live", ownWords: false })).reason, "own_words");
  assert.equal((await submitReply({ ...base, mode: "live", parentId: null })).reason, "no_parent");
  assert.equal((await submitReply({ ...base, mode: "live", publish: undefined })).reason, "no_publisher");
  assert.equal(calls.length, 1);
});

test("writing a reply: the chat's own composer and publisher, offered only where the chat offers it", () => {
  const reply = read("src/components/community2029/RoyalT6Reply2029.jsx"), parts = read("src/components/community2029/RoyalT6Parts2029.jsx"), view = read("src/components/community2029/RoyalT6Front2029.jsx");
  assert.match(reply, /import CommunityRichText2029 from "\.\/CommunityRichText2029\.jsx"/);
  assert.match(reply, /sod29-community-reply-target/);
  assert.doesNotMatch(reply, /publishCommunityMessage|fetch\(|supabase|\.rpc\(|localStorage|sessionStorage/);
  assert.match(parts, /msg\.source === "chat"/);               // a mail is answered by mail, a group message in its group
  assert.match(parts, /replyInPreview=\{canReply\}/);
  assert.match(view, /communityActionsLocked\(isAdmin\)/);   // the chat's own lock decides
  assert.match(view, /publish: publishCommunityMessage/);      // the chat's own publisher, no second write path
  assert.doesNotMatch(view, /\.rpc\(|supabase|fetch\(|insert\(/);
  assert.match(read("src/components/community2029/CommunityLive2029.jsx"), /replyInPreview = false/);
});


import { saveReturn, readReturn, targetHref, communityHrefOf, RETURN_MAX_AGE } from "../src/lib/community/communityRoyalTour6Return.js";
const memory = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); } }; };

test("exact return between the chat and the royal stream: only a same-site community address, expiry, no personal data", () => {
  const st = memory(), t0 = 1_000_000;
  assert.equal(communityHrefOf("/community", "?view=stream&thread=mail%3Aabc&ret=1"), "/community?view=stream&thread=mail%3Aabc");
  assert.equal(communityHrefOf("/community", "?view=classic&q=x"), "/community?q=x");
  assert.equal(communityHrefOf("/2029/me", ""), null);
  assert.ok(saveReturn(st, "stream", { href: "/community?view=stream&n=36", y: 4200.4, anchor: { id: "t6-u-a", top: 70.2 } }, t0));
  assert.deepEqual(readReturn(st, "stream", t0 + 1000), { href: "/community?view=stream&n=36", y: 4200, anchor: { id: "t6-u-a", top: 70 }, at: t0 });
  assert.equal(readReturn(st, "stream", t0 + RETURN_MAX_AGE + 1), null, "expires");
  assert.equal(readReturn(st, "classic", t0), null, "the other view has its own place");
  assert.equal(saveReturn(st, "stream", { href: "https://evil.example/community", y: 0 }, t0), false, "an outside address is never kept");
  assert.equal(saveReturn(st, "stream", { href: "/community//evil", y: 0 }, t0), false, "a path that only starts like it is refused");
  saveReturn(st, "stream", { href: "/community?view=stream", y: 0, anchor: { id: "<x>", top: 1 } }, t0);
  assert.equal(readReturn(st, "stream", t0).anchor, null, "an odd anchor id is dropped");
  assert.equal(targetHref(memory(), "stream"), "/community?view=stream&ret=1");
  assert.equal(targetHref(memory(), "classic"), "/community?ret=1");
  assert.equal(targetHref(st, "stream", t0), "/community?view=stream&ret=1");
});

test("opened thread: mail pages and chat levels are read on demand within a fixed budget, the stream scrolls into more pages, the review rooms are lazy and marked as demonstration", () => {
  const hook = read("src/components/community2029/RoyalT6Live2029.jsx"), front = read("src/components/community2029/RoyalT6Front2029.jsx"), live = read("src/components/community2029/CommunityRoyalStream6.jsx");
  assert.match(hook, /THREAD_BUDGET/);
  assert.match(hook, /completeThread/);
  assert.match(hook, /fetchCommunityReplies/);
  assert.doesNotMatch(hook, /fetch\(|supabase|\.rpc\(|insert\(/i);
  assert.match(front, /IntersectionObserver/);
  assert.match(front, /onThread/);
  assert.match(live, /VITE_ROYAL_HERE_REVIEW === "owner-only"/);
  assert.match(live, /React\.lazy\(\(\) => import\("\.\/RoyalT6ReviewRooms2029\.jsx"\)\)/);
  assert.doesNotMatch(live, /communityStreamSnapshot|communityRoyalTour2029/);
});

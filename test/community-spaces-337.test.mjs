// קהילה אחת, מרחבים פנימיים (337, 29.12.2026): the spaces are a VIEW over the one stream, decided by where a message comes from. Nothing is copied, nothing is a second thread store.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SPACES, DEFAULT_SPACE, isSpace, spaceOfMessage, spaceOfUnit, filterUnits, countBySpace, spaceHref } from "../src/lib/community/communitySpaces.js";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const chat = (id, targetType = "home") => ({ id, source: "chat", kind: "community", chatRow: { id, targetType } });
const unit = (id, ...msgs) => ({ id, msgs: msgs.map(msg => ({ msg })) });

test("the five spaces, in the order of the gate, the first is all", () => {
  assert.deepEqual(SPACES.map(s => s.id), ["all", "chat", "discussions", "groups", "discoveries"]);
  assert.deepEqual(SPACES.map(s => s.name), ["הכול", "צ׳אט", "דיונים", "קבוצות וערוצים", "גילויים"]);
  assert.equal(DEFAULT_SPACE, "all");
  assert.ok(isSpace("groups") && !isSpace("remez") && !isSpace(null) && !isSpace("ALL"));
});

test("a message belongs to one space, by its source: the chat room, a comment of a place, an arrival of a group, a channel or mail, a discovery", () => {
  assert.equal(spaceOfMessage(chat("a", "home")), "chat");
  assert.equal(spaceOfMessage(chat("a", null)), "chat");
  for (const type of ["number", "post", "topic", "book", "journey"]) assert.equal(spaceOfMessage(chat("a", type)), "discussions", type);
  for (const source of ["mail", "reality-stream", "community", "torat-haremez"]) assert.equal(spaceOfMessage({ id: "g", source, kind: "community" }), "groups", source);
  assert.equal(spaceOfMessage({ id: "gematria:1", source: "gematria", kind: "community" }), "discoveries");
  assert.equal(spaceOfMessage(null), "chat");
});

test("a thread belongs to the space of its ROOT: the reply of a place comment, written in the chat, stays in the discussion it answers", () => {
  const thread = unit("t", chat("root", "post"), chat("reply", "home"));
  assert.equal(spaceOfUnit(thread), "discussions");
  assert.equal(spaceOfUnit(unit("e", { id: "m", source: "mail", kind: "community" })), "groups");
  assert.equal(spaceOfUnit({ id: "x", msgs: [] }), "chat");
});

test("all shows every thread once; a space shows only its own; counts add up", () => {
  const units = [unit("1", chat("a")), unit("2", chat("b", "post")), unit("3", { id: "m", source: "mail", kind: "community" }), unit("4", { id: "gematria:2", source: "gematria", kind: "community" }), unit("5", chat("c"))];
  assert.equal(filterUnits(units, "all").length, 5);
  assert.deepEqual(filterUnits(units, "chat").map(u => u.id), ["1", "5"]);
  assert.deepEqual(filterUnits(units, "discussions").map(u => u.id), ["2"]);
  assert.deepEqual(filterUnits(units, "groups").map(u => u.id), ["3"]);
  assert.deepEqual(filterUnits(units, "discoveries").map(u => u.id), ["4"]);
  assert.deepEqual(filterUnits(units, "nonsense").map(u => u.id), ["1", "2", "3", "4", "5"], "an unknown space is all, never an empty page");
  const counts = countBySpace(units);
  assert.deepEqual(counts, { all: 5, chat: 2, discussions: 1, groups: 1, discoveries: 1 });
});

test("the address of a space is one parameter and 'all' leaves it out", () => {
  assert.equal(spaceHref("?view=stream", "discussions"), "?view=stream&space=discussions");
  assert.equal(spaceHref("?view=stream&space=chat&n=24", "all"), "?view=stream");
  assert.equal(spaceHref("?view=stream&space=chat&thread=a", "groups"), "?view=stream&space=groups");
});

test("no second thread infrastructure and no second reader: the module is pure", () => {
  const source = read("src/lib/community/communitySpaces.js").replace(/\/\/.*$/gm, "");
  assert.ok(!/\.rpc\(|\.from\(|\.insert\(|fetch\(|localStorage|sessionStorage|createContext|import\.meta/.test(source));
});

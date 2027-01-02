// קהילה אחת, מרחבים פנימיים (337, 29.12.2026): the spaces are a VIEW over the one stream, decided by where a message comes from. Nothing is copied, nothing is a second thread store.
import { spaceLink } from "../src/lib/community/communitySpaces.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SPACES, DEFAULT_SPACE, isSpace, spaceOfMessage, spaceOfUnit, filterUnits, countBySpace, spaceHref } from "../src/lib/community/communitySpaces.js";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const chat = (id, targetType = "home") => ({ id, source: "chat", kind: "community", chatRow: { id, targetType } });
const unit = (id, ...msgs) => ({ id, msgs: msgs.map(msg => ({ msg })) });

test("the five spaces, in the order of the gate, the first is all", () => {
  assert.deepEqual(SPACES.map(s => s.id), ["all", "chat", "discussions", "groups", "discoveries"]);
  assert.deepEqual(SPACES.map(s => s.name), ["הכול", "צ׳אט", "דיונים מכל האתר", "קבוצות וערוצים", "גילויים"]);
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

test("wiring: closed by default, open only with REMEZ_OPEN or the isolated review build's own flag; the classic chat and the shared reader are the only readers", () => {
  const open = read("src/lib/community/communitySpacesOpen.js");
  assert.match(open, /export const SPACES_ON = REMEZ_OPEN \|\| import\.meta\.env\.VITE_COMMUNITY_ONE_PREVIEW === "true";/);
  const front = read("src/components/community2029/RoyalT6Front2029.jsx"), live = read("src/components/community2029/RoyalT6Live2029.jsx");
  assert.match(front, /\{SPACES_ON && room === "front" && <CommunitySpacesBar current=\{space\}/, "the gate is drawn only when open");
  assert.match(front, /classic && !SPACES_ON && <Menu6/, "closed, the two-door menu is exactly what it was");
  assert.match(front, /SPACES_ON \? filterUnits\(units, space\) : units/, "closed, the list is every unit");
  assert.match(live, /places = useRef\(\{ offset: 0, done: !SPACES_ON, rows: \[\] \}\)/, "closed, the places are never read");
  assert.match(live, /import\("\.\.\/\.\.\/lib\/community\/communityRecent2029\.js"\)/, "the discussions come through the shared reader, lazily");
  assert.ok(!/\.from\("research_contributions"\)/.test(live), "the stream adds no reader of its own");
  assert.match(front, /const latest = useRef\(params\); latest\.current = params;/, "the gradual loading never undoes an opened thread");
  for (const file of ["scripts/build-public-reading-production.mjs", "public-reading-deploy/vercel.json", "vercel.json"]) assert.ok(!/VITE_COMMUNITY_ONE_PREVIEW/.test(read(file)), file + " must not carry the review flag");
  assert.equal(read("src/lib/community/communityHierarchy2029.js").match(/export const REMEZ_OPEN = (\w+);/)[1], "false", "this change does not open the community");
});

test("one gate: the chat space is the main chat itself, every other space is the stream's view; no second button leads to the chat", () => {
  assert.equal(spaceLink("chat"), "/community");
  assert.equal(spaceLink("all"), "/community?view=stream");
  assert.equal(spaceLink("discussions"), "/community?view=stream&space=discussions");
  const bar = read("src/components/community2029/CommunitySpacesBar.jsx"), front = read("src/components/community2029/RoyalT6Front2029.jsx"), page = read("src/pages/CommunityChatTransition2029Page.jsx");
  assert.match(bar, /<details className="cs-bar"/, "folded to one line");
  assert.match(bar, /aria-current=\{space\.id === current \? "page" : undefined\}/);
  assert.ok(!/talk\.classic|לצ׳אט הוותיק/.test(bar + front), "the old second button is gone");
  assert.match(front, /classic && !SPACES_ON && <Menu6/);
  assert.match(page, /(?:REMEZ_OPEN \|\| )?import\.meta\.env\.VITE_COMMUNITY_ONE_PREVIEW === "true" \? React\.lazy\(\(\) => import\("\.\/CommunitySpacesGate\.jsx"\)\) : null/, "closed, the chat page is exactly what it was");
  if (/export const REMEZ_OPEN = true;/.test(read("src/lib/community/communityHierarchy2029.js"))) assert.match(page, /REMEZ_OPEN \|\| import\.meta/, "the commit that opens the community mounts the gate on the chat page");
});

test("one responsive standard: a golden thread on a phone, columns on a desk, one markup; the activity clock is kept and the gate has no second line of hint", () => {
  const css = read("src/components/community2029/communitySpaces.css"), front = read("src/components/community2029/RoyalT6Front2029.jsx"), bar = read("src/components/community2029/CommunitySpacesBar.jsx");
  assert.match(front, /data-look=\{SPACES_ON \? "auto" : undefined\}/);
  assert.match(css, /@media \(max-width:719\.98px\)\{[\s\S]*?\.t6\[data-look="auto"\] \.t6-main::before/, "phone: the thread");
  assert.match(css, /@media \(min-width:720px\)\{[\s\S]*?column-width:21rem/, "desk: columns");
  assert.match(css, /t6-main\[data-few\]\{column-width:auto;column-count:1/, "little content: one column, no empty columns");
  assert.match(front, /className="t6-clock t6-clock-fold"><summary className="t6-word" data-action-id="talk\.clock">שעון הפעילות/, "the clock stays, folded");
  assert.ok(!/cs-hint/.test(bar + css), "no repeated hint line");
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(css), "palette tokens only: no hex in the product css");
});

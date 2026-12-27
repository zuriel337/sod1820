// What every room of the palace inherits (ZURIEL 27.12.2026, journal d1138a4b). The build asks it of every real room; here the question itself is tested.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { ROOM_OPENINGS } from "../public-reading-deploy/room-opening.js";
import { OWN_WAITING, WITHOUT_HELP, roomStandards } from "../scripts/lib/room-standards.mjs";

const tree = html => new JSDOM(`<body>${html}</body>`).window.document.body;
const NAME = '<span class="room-title"><h1>חדר חדש</h1><span data-room-help="posts"></span></span>';
const WAIT = '<p role="status" aria-busy="true" class="waiting-line"><span class="waiting-line-words">טוען את החדר… <i>0 שנ׳</i></span></p>';

test("a new room with the mark beside its name and the one waiting line passes", () => {
  assert.deepEqual(roomStandards("new-room", tree(NAME + WAIT)), []);
});

test("a new room without the mark, or with waiting words of its own, stops the build and is told what to do", () => {
  const [help, waiting] = roomStandards("new-room", tree('<h1>חדר חדש</h1><p role="status">טוען את החדר…</p>'));
  assert.match(help, /^room_without_help:new-room: .*RoomTitle help="new-room"/);
  assert.match(waiting, /^room_own_waiting_words:new-room:טוען את החדר…: use <WaitingLine>/);
  assert.match(roomStandards("new-room", tree(NAME + '<div style="min-height:100vh">מכין את המפה…</div>'))[0], /room_own_waiting_words/, "a style or another element does not hide it");
});

test("the mark sits beside the name, once, and has words", () => {
  assert.match(roomStandards("new-room", tree(`<h1>חדר</h1><span data-room-help="posts"></span>`))[0], /room_help_away_from_the_name/);
  assert.match(roomStandards("new-room", tree(NAME + NAME))[0], /room_help_twice/);
  assert.match(roomStandards("new-room", tree(NAME.replace("posts", "nothing-written")))[0], /room_help_without_words:new-room:nothing-written/);
});

test("words that are not shown, a finished sentence and the canonical forms are not waiting words", () => {
  assert.deepEqual(roomStandards("new-room", tree(`${NAME}<p aria-hidden="true">טוען מקור…</p><p>קורא יקר, ברוכים הבאים.</p><section class="sod-canonical-progress"><strong>קורא מה מחפשים באתר…</strong></section>`)), []);
});

test("the lists: real rooms only, a reason for each, and a reason that stopped being true is told", () => {
  const rooms = new Set(ROOM_OPENINGS.map(room => room.name));
  for (const [name, reason] of [...Object.entries(WITHOUT_HELP), ...Object.entries(OWN_WAITING)]) { assert.ok(rooms.has(name), name); assert.ok(reason.length > 10, name); }
  assert.ok(Object.keys(WITHOUT_HELP).length <= 10 && Object.keys(OWN_WAITING).length <= 2, "the lists may only get shorter");
  assert.match(roomStandards("contact", tree(NAME))[0], /room_reason_no_longer_true:contact/);
  assert.match(roomStandards("gallery", tree(NAME))[0], /room_reason_no_longer_true:gallery/);
});

test("the build asks this of the room it has just drawn, before the room is written", () => {
  const build = readFileSync(new URL("../scripts/render-room-openings.mjs", import.meta.url), "utf8");
  assert.match(build, /roomStandards\(room\.name, first\.tree\); if \(missing\.length\) throw/);
  assert.ok(build.indexOf("roomStandards(room.name") < build.indexOf("await writeFile(resolve(target, `${room.name}.html`)"));
});

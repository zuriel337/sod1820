import test from "node:test";
import assert from "node:assert/strict";
import { roomPlace337 } from "../src/components/experience2029/homeRoomPlace337.js";

test("an empty room gives back only the part of its place that stands below the screen", () => {
  assert.equal(roomPlace337({ top: 844, bottom: 1600 }, 844), 0, "still ahead: it closes whole, nothing seen moves");
  assert.equal(roomPlace337({ top: 500, bottom: 1590 }, 844), 344, "partly seen: it closes to the end of the screen");
  assert.equal(roomPlace337({ top: -200, bottom: 1000 }, 844), 1044, "the part that already passed stays, too");
  assert.equal(roomPlace337({ top: 100, bottom: 800 }, 844), null, "the next room is already on the screen: nothing moves");
  assert.equal(roomPlace337({ top: -900, bottom: -10 }, 844), null, "above the reader: closing it would pull the page");
});

test("whatever is on the screen never moves, wherever the room stands", () => {
  for (let top = -1500; top <= 1500; top += 37) for (const height of [120, 396, 1000]) {
    const place = roomPlace337({ top, bottom: top + height }, 844);
    if (place != null) assert.ok(top + place >= Math.min(844, top + height), `${top}/${height}`);
  }
});

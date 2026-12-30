// The independent review of the experience before a room is accepted (Design V2 §12.1.2): what the guard of the acceptance matrix refuses.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ADVICE, CRITERIA, reviewProblems, reviewSection } from "../scripts/lib/roomReview2029.mjs";

const matrix = JSON.parse(readFileSync(new URL("../docs/reviews/royal-unified-preview-20261217/acceptance-matrix.json", import.meta.url), "utf8"));
const recorded = (id) => id === "a1b2c3d4";
const problems = (m, before = null) => reviewProblems(m, { recorded, before });
/** The cipher with a full review; `change` breaks one thing in it. */
const reviewed = (change = () => {}) => {
  const m = structuredClone(matrix), room = m.rooms.find((r) => r.id === "els"), [first, second] = m.abilities.filter((a) => a.state === "live");
  room.review = { state: "reviewed", version: "0123456789abcdef0123456789abcdef01234567", on: "2026-12-31", journal: "0a1b2c3d", madeBy: ["maker one", "maker two"],
    reviewedBy: { experience: "reviewer one", function: "reviewer two" }, answers: Object.fromEntries(Object.keys(CRITERIA).map((id) => [id, "an answer in words"])),
    advice: [{ kind: "keep", ability: first.id, why: "it is the first discovery" }, { kind: "deeper", ability: second.id, why: "it is for a second visit", where: "under the tools", steps: 1 }] };
  change(room.review, m, second); return m;
};
const refused = (change, words) => { const found = problems(reviewed(change)); assert.equal(found.length, 1, found.join("\n") || "nothing was refused"); assert.match(found[0], words); };

test("every room of the matrix says where its review stands, and the cipher is the first", () => {
  assert.deepEqual(problems(matrix), []);
  assert.deepEqual(matrix.review.first, ["els"]);
  assert.equal(matrix.rooms.filter((r) => r.review?.state).length, matrix.rooms.length);
});
test("a full review by two people who did not make the room is taken as it is", () => { assert.deepEqual(problems(reviewed()), []); });
test("a room without the field is refused", () => {
  const m = structuredClone(matrix); delete m.rooms[3].review;
  assert.match(problems(m).join("\n"), new RegExp(`${m.rooms[3].id} / review: has no state`));
});
test("who made the room cannot review it, on either part", () => {
  refused((r) => { r.reviewedBy.experience = "maker one"; }, /made the room and cannot review it/);
  refused((r) => { r.reviewedBy.function = "maker two"; }, /made the room and cannot review it/);
  refused((r) => { delete r.reviewedBy.function; }, /nobody reviewed/);
});
test("each of the eight questions has its own answer", () => {
  for (const [id, label] of Object.entries(CRITERIA)) refused((r) => { r.answers[id] = " "; }, new RegExp(`no answer on ${label}`));
});
test("a review holds only for the exact version it names", () => {
  refused((r) => { r.version = "0123456789"; }, /exact version/);
  refused((r) => { r.version = "0".repeat(40); }, /exact version/);
});
test("what leaves the first view or goes deeper says where it is and in how many steps", () => {
  for (const kind of ["off-first-view", "deeper"]) {
    refused((r) => { r.advice[1] = { ...r.advice[1], kind, where: "" }; }, new RegExp(`${ADVICE[kind]}.*does not say where`));
    refused((r) => { r.advice[1] = { ...r.advice[1], kind, steps: 0 }; }, new RegExp(`${ADVICE[kind]}.*how many steps`));
  }
});
test("an advice never cancels an ability: only a recorded decision of ZURIEL does", () => {
  refused((r, m, ability) => { ability.state = "gone"; }, /cancelled only by a decision/);
  refused((r, m, ability) => { ability.state = "closed"; ability.decisionId = "ffffffff"; }, /cancelled only by a decision/);
  assert.deepEqual(problems(reviewed((r, m, ability) => { ability.state = "closed"; ability.decisionId = "a1b2c3d4"; })), []);
});
test("a room is accepted only with ZURIEL's decision and with what was done for every advice", () => {
  const accept = (r) => { r.state = "accepted"; r.decisionId = "a1b2c3d4"; for (const a of r.advice) a.outcome = "done"; };
  assert.deepEqual(problems(reviewed(accept)), []);
  refused((r) => { accept(r); delete r.decisionId; }, /without a decision of ZURIEL/);
  refused((r) => { accept(r); r.advice[0].outcome = ""; }, /without saying what was done/);
});
test("a review that existed is not dropped in silence", () => {
  const waits = (extra = {}) => { const m = structuredClone(matrix); m.rooms.find((r) => r.id === "els").review = { state: "waiting", ...extra }; return m; };
  assert.match(problems(waits(), reviewed()).join("\n"), /why the review was reopened/);
  assert.deepEqual(problems(waits({ again: "the first screen changed after the review" }), reviewed()), []);
  assert.match(problems(waits({ version: "x" })).join("\n"), /still says that it waits/);
});
test("the written matrix shows the state of the rooms and the review itself", () => {
  assert.match(reviewSection(matrix).join("\n"), /לפני ביקורת: \d+/);
  const shown = reviewSection(reviewed()).join("\n");
  for (const label of [...Object.values(CRITERIA), "under the tools, צעד אחד"]) assert.ok(shown.includes(label), label);
});

// The independent review of the experience before a room is accepted (Design V2 §12.1.2): what the guard of the acceptance matrix refuses.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ADVICE, CRITERIA, reviewProblems, reviewSection } from "../scripts/lib/roomReview2029.mjs";
import * as palace from "../scripts/lib/palaceMatrix2029.mjs";
import { RESULTS_FILE } from "../scripts/lib/matrixResults2029.mjs";

const matrix = JSON.parse(readFileSync(new URL("../docs/reviews/royal-unified-preview-20261217/acceptance-matrix.json", import.meta.url), "utf8"));
const VERSION = "0123456789abcdef0123456789abcdef01234567", OTHER = "89abcdef0123456789abcdef0123456789abcdef", id = (n) => `5e6f7a8b-2222-4222-8222-${String(n).padStart(12, "0")}`, ACCEPT = id(1), CLOSE = id(2);
const rules = { [ACCEPT]: { action: "accept", target: "review/els", version: VERSION }, [CLOSE]: { action: "close", target: null } };
const ruled = (target, actions, { id: one = null, version = null } = {}) => Object.entries(rules).some(([key, x]) => (one === null || key === one) && actions.includes(x.action) && (x.target === null || x.target === target) && (version === null || !x.version || x.version === version));
const problems = (m, before = null, dateOf = () => null) => reviewProblems(m, { ruled, before, dateOf });
const EXPERIENCE = { "visual-load": "המטריצה והשאלה לבדן ממלאות את המסך הראשון", "action-load": "שלוש פעולות פתוחות והשאר מאחורי כלים", clarity: "השורה מתחת למטריצה מסבירה את הדילוג", hierarchy: "קודם הציר ואז המילים שסביבו",
  simplicity: "חיפוש מילה דורש הקלדה ולחיצה אחת", beauty: "הזהב על הקלף מאיר רק את הציר", usability: "באגודל אחד מגיעים לשיתוף ולשמירה", accessibility: "קורא מסך מקריא את האותיות לפי שורות" };
const FUNCTION = { "visual-load": "חמש מגירות נשארו סגורות בפתיחה", "action-load": "אחת עשרה הפעולות הישנות נספרו ונמצאו", clarity: "סריקה חלקית כותבת כמה דילוגים נבדקו", hierarchy: "השמורים שלי עומדים לפני הספרייה הציבורית",
  simplicity: "קישור ישן פותח מטריצה בלי שאלה נוספת", beauty: "בתאורת לילה הרשת אינה בוהקת", usability: "רענון מחזיר לאותו מופע ולאותה הגדלה", accessibility: "מקש הטאב עובר על כל הכלים לפי הסדר" };
/** The cipher with a full review; `change` breaks one thing in it. */
const reviewed = (change = () => {}) => {
  const m = structuredClone(matrix), room = m.rooms.find((r) => r.id === "els"), [first, second] = m.abilities.filter((a) => a.state === "live");
  const review = (by, n, answers) => ({ by, journal: id(n), at: "2026-12-31", version: VERSION, answers: { ...answers } });
  room.review = { state: "reviewed", version: VERSION, versionDate: "2026-12-31", makers: ["maker one", "maker two"], reviews: { experience: review("reviewer one", 11, EXPERIENCE), function: review("reviewer two", 12, FUNCTION) },
    advice: [{ kind: "keep", ability: first.id, why: "it is the first discovery" }, { kind: "deeper", ability: second.id, why: "it is for a second visit", where: "under the tools", steps: 1 }] };
  change(room.review, m, second); return m;
};
const refused = (change, words, ...more) => { const found = problems(reviewed(change), ...more); assert.equal(found.length, 1, found.join("\n") || "nothing was refused"); assert.match(found[0], words); };
const accept = (r) => { r.state = "accepted"; r.decisionId = ACCEPT; for (const a of r.advice) a.outcome = "done"; };

test("every room of the matrix says where its review stands, and the cipher is the first", () => {
  assert.deepEqual(problems(matrix), []);
  assert.deepEqual(matrix.review.first, ["els"]);
  assert.equal(matrix.rooms.filter((r) => r.review?.state).length, matrix.rooms.length);
});
test("two full reviews, by two people who did not make the room, are taken as they are", () => { assert.deepEqual(problems(reviewed()), []); assert.deepEqual(problems(reviewed(accept)), []); });
test("a room without the field is refused", () => {
  const m = structuredClone(matrix); delete m.rooms[3].review;
  assert.match(problems(m).join("\n"), new RegExp(`${m.rooms[3].id} / review: has no state`));
});
test("two reviewers differ from each other and from whoever made the room", () => {
  refused((r) => { r.reviews.function.by = "reviewer one"; }, /reviewed both parts, and two people are needed/);
  refused((r) => { r.reviews.function.by = " Reviewer One "; }, /reviewed both parts/);
  refused((r) => { r.reviews.experience.by = "maker one"; }, /made the room and cannot review it/);
  refused((r) => { r.reviews.function.by = "Maker Two"; }, /made the room and cannot review it/);
  refused((r) => { delete r.reviews.function; }, /nobody reviewed/);
  refused((r) => { r.makers = []; }, /who designed and built/);
});
test("each review has a journal row of its own, from the day of the version or later", () => {
  refused((r) => { r.reviews.function.journal = r.reviews.experience.journal; }, /leans on journal row 5e6f7a8b, which is already used/);
  refused((r, m) => { r.reviews.function.journal = Object.keys(m.decisions)[0]; }, /which is already used/);
  refused((r) => { r.reviews.function.journal = "5e6f7a8b"; }, /names no journal row by its full id/);
  refused((r) => { r.reviews.function.at = "2026-11-02"; }, /is from 2026-11-02, before the version it speaks of \(2026-12-31\)/);
  refused((r) => { delete r.reviews.function.at; }, /has no date/);
  // The day of the version is the day of that commit, where this copy of the repository holds it.
  refused(() => {}, /the version is from 2027-01-02, and not from 2026-12-31/, null, () => "2027-01-02");
  assert.deepEqual(problems(reviewed(), null, () => "2026-12-31"), []);
  // The same row cannot serve another room either.
  const two = reviewed(); two.rooms.find((r) => r.id === "home").review = structuredClone(two.rooms.find((r) => r.id === "els").review);
  assert.equal(problems(two).filter((line) => /which is already used/.test(line)).length, 2);
});
test("each review has eight answers about this room: none empty, none repeated, none that fits any room", () => {
  for (const [key, label] of Object.entries(CRITERIA)) for (const part of ["experience", "function"]) refused((r) => { r.reviews[part].answers[key] = " "; }, new RegExp(`has no answer on ${label}`));
  for (const words of ["תקין", "נבדק ונמצא תקין", "הכול טוב, אין הערות", "looks good, no issues found"]) assert.ok(problems(reviewed((r) => { r.reviews.function.answers.clarity = words; })).some((line) => /words that fit any room/.test(line)), words);
  refused((r) => { r.reviews.function.answers.clarity = r.reviews.function.answers.beauty; }, /in the words of another answer/);
  refused((r) => { r.reviews.function.answers.clarity = `${r.reviews.experience.answers.clarity}.`; }, /in the words of another answer/);
  assert.equal(problems(reviewed((r) => { for (const one of Object.values(r.reviews)) for (const key of Object.keys(CRITERIA)) one.answers[key] = "an answer in words"; })).length, 15, "one sentence sixteen times is one answer");
});
test("a review holds only for the exact version it names", () => {
  assert.match(problems(reviewed((r) => { for (const one of [r, ...Object.values(r.reviews)]) one.version = "0123456789"; })).join("\n"), /exact version/);
  assert.match(problems(reviewed((r) => { for (const one of [r, ...Object.values(r.reviews)]) one.version = "0".repeat(40); })).join("\n"), /exact version/);
  refused((r) => { r.reviews.function.version = OTHER; }, /is about another version/);
});
test("what leaves the first view or goes deeper says where it is and in how many steps", () => {
  for (const kind of ["off-first-view", "deeper"]) {
    refused((r) => { r.advice[1] = { ...r.advice[1], kind, where: "" }; }, new RegExp(`${ADVICE[kind]}.*does not say where`));
    refused((r) => { r.advice[1] = { ...r.advice[1], kind, steps: 0 }; }, new RegExp(`${ADVICE[kind]}.*how many steps`));
  }
});
test("an advice never cancels an ability: only a decision of ZURIEL to close it does", () => {
  refused((r, m, ability) => { ability.state = "gone"; }, /cancelled only by a decision/);
  for (const other of [ACCEPT, id(99)]) refused((r, m, ability) => { ability.state = "closed"; ability.decisionId = other; }, /cancelled only by a decision/);
  assert.deepEqual(problems(reviewed((r, m, ability) => { ability.state = "closed"; ability.decisionId = CLOSE; })), []);
});
test("a room is accepted only by ZURIEL's decision to accept it, in this version, and with what was done for every advice", () => {
  refused((r) => { accept(r); delete r.decisionId; }, /without a decision of ZURIEL to accept this room in this exact version/);
  refused((r) => { accept(r); r.decisionId = CLOSE; }, /without a decision of ZURIEL to accept/);
  refused((r) => { accept(r); for (const one of [r, ...Object.values(r.reviews)]) one.version = OTHER; }, /without a decision of ZURIEL to accept/);
  refused((r) => { accept(r); r.advice[0].outcome = ""; }, /without saying what was done/);
});
test("the whole guard refuses an acceptance that leans on a decision about something else, and takes the honest one", async () => {
  const sources = await palace.matrixSources({ base: null }), MAIL = "0d87ad12-1111-4111-8111-111111111111", day = "2026-12-31";
  const found = (key, x) => { const m = reviewed(accept), room = m.rooms.find((r) => r.id === "els"), quote = "the words that were said"; room.review.decisionId = key; m.decisions[key] = { subject: "a decision of this test", quote, ...x };
    const head = "| החלטה | על מה | פעולה | יום | חלה על | הנוסח ביומן |\n|---|---|---|---|---|---|\n", row = `| \`${key}\` | a decision of this test | ${palace.DECISIONS[x.action]} | ${x.version} | ${x.applies.map((target) => `\`${target}\``).join(", ")} | ${quote} |\n`;
    assert.ok(sources.plan.includes(head)); const plan = sources.plan.replace(head, () => `${head}${row}`); return palace.matrixProblems(m, { ...sources, plan, dateOf: () => day }); };
  assert.ok(found(MAIL, { action: "pause", version: day, applies: ["ability/LR-signup-03"] }).some((line) => /els \/ review: is accepted without a decision/.test(line)));
  assert.ok(found(MAIL, { action: "accept", version: OTHER, applies: ["review/els"] }).some((line) => /els \/ review: is accepted without a decision/.test(line)));
  assert.ok(found(MAIL, { action: "accept", version: day, applies: ["review/els"] }).some((line) => /accepts without naming the exact version/.test(line)));
  assert.deepEqual(found(ACCEPT, { action: "accept", version: VERSION, applies: ["review/els"] }), []);
  assert.ok(sources.results.head, RESULTS_FILE);
});
test("a review that existed is not dropped in silence", () => {
  const waits = (extra = {}) => { const m = structuredClone(matrix); m.rooms.find((r) => r.id === "els").review = { state: "waiting", ...extra }; return m; };
  assert.match(problems(waits(), reviewed()).join("\n"), /why the review was reopened/);
  assert.deepEqual(problems(waits({ again: "the first screen changed after the review" }), reviewed()), []);
  assert.match(problems(waits({ version: "x" })).join("\n"), /still says that it waits/);
});
test("the written matrix shows the state of the rooms and both reviews", () => {
  assert.match(reviewSection(matrix).join("\n"), /לפני ביקורת: \d+/);
  const shown = reviewSection(reviewed()).join("\n");
  for (const label of [...Object.values(CRITERIA), "under the tools, צעד אחד", "reviewer one", "reviewer two", EXPERIENCE.clarity, FUNCTION.clarity, id(11), id(12)]) assert.ok(shown.includes(label), label);
});

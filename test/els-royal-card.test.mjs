import { test } from "node:test";
import assert from "node:assert/strict";
import { projectElsMatrixCard } from "../src/components/experience2029/elsMatrixCard2029.js";
import { projectElsFilm, projectPresentation } from "../src/components/experience2029/elsPresentation2029.js";
import { projectFindingColor } from "../src/components/experience2029/elsFindingColors2029.js";

const matrix = {
  S: 24, r0: 0, r1: 15, c0: 0, cw: 24,
  rows: Array.from({ length: 16 }, () => "אבגדהוזחטיכלמנסעפצקרשתאב"),
  marks: Array.from({ length: 13 }, (_, i) => ({ i: 8 + 24 * i, type: "main" })),
  sourceMarks: [{ i: 9, color: "#2f9e5a" }],
};

test("Royal card keeps the absolute letters, the exact highlights and full height of a long axis", () => {
  const state = { termRaw: "צופן", verification: { state: "MATCH" }, axis: { skip: 24 }, matrix };
  const card = projectElsMatrixCard(state);
  assert.ok(card.size >= 26);
  assert.equal(card.rows.flat().filter(cell => cell.type === "main").length, 13);
  const item = card.rows.flat().find(cell => cell.i === 9);
  assert.equal(item.text, matrix.rows[0][9]);
  assert.equal(item.fill, projectFindingColor("#2f9e5a", card.palette));
  assert.deepEqual(projectElsMatrixCard(state), card);
  assert.equal(projectElsMatrixCard({ ...state, verification: { state: "PENDING" } }), null);
});

test("Publication crop keeps the original marked coordinates and zooms in on a narrow axis", () => {
  const state = { termRaw: "צופן", verification: { state: "MATCH" }, axis: { skip: 24 }, matrix };
  const full = projectElsMatrixCard(state);
  const publication = projectElsMatrixCard(state, "dark", { publication: true });
  const marked = card => card.rows.flat().filter(cell => cell.type).map(({ i, text, type }) => ({ i, text, type }));
  assert.equal(full.window.cw, 18);
  assert.equal(publication.window.cw, 9);
  assert.deepEqual(marked(publication), marked(full));
});

test("film follows the signed reading order and lights an intersection once", () => {
  const state = {
    status: "ok", termRaw: "אות", verification: { state: "MATCH" },
    axis: { direction: "back", hitId: "8_-1_32" },
    matrix: { marks: [16,24,32].map(i => ({ type: "main", i })) },
    findings: [{ t: "צור", hits: [{ hitId: "3_1_21", shown: true, verified: true }] }],
  };
  const manual = projectPresentation(state);
  assert.deepEqual(manual.steps.map(x => x.indices), [[32,24,16],[21,24,27]]);
  const film = projectElsFilm(manual);
  assert.deepEqual(film.steps.flatMap(x => x.indices), [32,24,16,21,27]);
  assert.equal(film.earliest.get(24), 1);
});

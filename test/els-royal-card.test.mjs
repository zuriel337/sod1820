import { test } from "node:test";
import assert from "node:assert/strict";
import { projectElsMatrixCard } from "../src/components/experience2029/elsMatrixCard2029.js";
import { projectElsFilm, projectPresentation } from "../src/components/experience2029/elsPresentation2029.js";
import { projectFindingColor } from "../src/components/experience2029/elsFindingColors2029.js";

import { inlineMatrixImage, matrixImageReceipt, savedMatrixImage } from "../src/lib/elsMatrixImage.js";
import { projectPublicCipher2029 } from "../src/lib/research/publicLibraryContinuity2029.js";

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

test("saved image includes the verified axis even when hidden in the workspace, with or without extra marks", () => {
  const state = { verification: { state: "MATCH" }, displayTitle: "כותרת", authorName: "חוקר לדוגמה",
    axis: { start: 56, direction: "back", skip: 24, length: 3 }, ui: { hideMain: true },
    matrix: { ...matrix, marks: [], sourceMarks: [] } };
  const draw = () => projectElsMatrixCard(state, "dark", { publication: true });
  const card = draw();
  assert.deepEqual([card.title, card.skip, card.credit], ["כותרת", 24, "חוקר לדוגמה"]);
  assert.deepEqual(card.rows.flat().filter(cell => cell.fill).map(cell => cell.i), [8,32,56]);
  state.matrix.marks = [{ i: 10, type: "finding", color: "#2f9e5a" }];
  state.matrix.sourceMarks = [{ i: 9, color: "#2f9e5a" }, { i: 8, color: "#2f9e5a" }];
  const marks = draw().rows.flat().filter(cell => cell.fill);
  assert.deepEqual(marks.map(cell => cell.type), ["main","source","finding","main","main"]);
  assert.equal(marks[0].fill, card.palette.matrix.axis);
  assert.equal(state.matrix.marks.length, 1);
  state.verification.state = "PENDING";
  assert.equal(draw(), null);
});

test("one versioned receipt, bounded private data, failure and page-only retry", () => {
  // Byte decoding is exercised by the real browser test.
  const inline = "data:image/webp;base64,UklGRg==";
  const value = matrixImageReceipt({ inline });
  const row = { saved_matrix_image: value, visibility:"private", status:"draft", title:"תורה", id:"record", slug:"test" };
  assert.equal(savedMatrixImage({}).status,"not_created");
  assert.equal(savedMatrixImage(row).inline, inline);
  assert.equal(value.version, 1);
  assert.ok(Date.parse(value.generatedAt));
  assert.equal(matrixImageReceipt({inline},null,{budget:1}).status,"failed");
  assert.equal(matrixImageReceipt({}, null).status,"failed");
  assert.equal(matrixImageReceipt({ get inline() { throw Error("encoding"); } }).status,"failed");
  for (const unsafe of ["https://example.org/private.png","data:image/svg+xml;base64,UklGRg==",inline+"A".repeat(48000)]) {
    assert.equal(inlineMatrixImage(unsafe),null);
  }
  assert.equal(projectPublicCipher2029(row),null);
  const published = { ...row, status:"published", visibility:"public" };
  assert.equal(projectPublicCipher2029(published).matrixImage, inline);
  assert.equal(projectPublicCipher2029(published,{detail:true}).matrixImage,inline);
  assert.equal(projectPublicCipher2029({...published,saved_matrix_image:{...value,status:"failed"}}).matrixImage,null);
  assert.equal(projectPublicCipher2029({...published,saved_matrix_image:{...value,version:2}}).matrixImage,null);
  const retry = () => matrixImageReceipt({ shape:"png" }, "url", { pageOnly:true });
  assert.deepEqual(retry(),retry());
  assert.equal(savedMatrixImage({saved_matrix_image:retry(),saved_shape:"url",created_at:"2026-01-01"}).generatedAt,"2026-01-01");
});

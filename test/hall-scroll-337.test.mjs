// The calculators of the Hall on one scroll (ZURIEL 25.12.2026): they wear the calculator's signs, say the number of every cut from the room's own calculation, and change no value.
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const at = f => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const room = at("public/royal337/heichal-v20.html"), look = at("src/components/heichal/scroll337.css"), seals = at("src/components/heichal/methodSeals.js");
const hall = at("src/pages/Heichal2029Page.jsx"), lab = at("src/components/heichal/methods/LabFrame.jsx");

test("the letters, the shapes and the mathematics stand on the same scroll, each with its own drawing in it", () => {
  assert.equal(room.split('<div class="scroll337${e.gat17?" gat337":""}">${e.gat17?gatHead337(e,t):""}').length, 2);
  assert.equal(room.split('again337("math")+`<div class="scroll337 math337">${Jb()}</div>`').length, 2);
  for (const own of ["function gatHead337(", "function gatMark337(", "function stones337("]) assert.equal(room.split(own).length, 2, own);
  for (const rule of look.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(?:^|[}{])\s*(html[^{]*)\{/g)) assert.match(rule[1], /scroll337/, rule[1]);
});
test("the number of a cut is the number the room gives when it is opened, never a second calculation", () => {
  assert.ok(room.includes("num(t.gat17?0:Jt({...t,ids8:o[g].ids},e).n)"), "a cut uses the room's own reading");
  assert.ok(room.includes('+num(e.whole)'), "the whole expression uses the room's own total");
});
test("a cut of a shape is told with the number of the room itself, and the stones of a number are its own prime factors", () => {
  assert.ok(room.includes("Jt({...e,ids8:f.ids},t).n")); assert.ok(room.includes("${stones337(a.factorization.factors)}"));
});
test("the mathematics and the crossings hold their own line of writing, and the first word opens them on the whole expression", () => {
  for (const space of ["math", "cross"]) assert.ok(room.includes(`again337("${space}")+`), space);
  assert.match(room, /ev\.target\.id==="wordForm8"&&\["cross","math"\]\.includes\(root\.dataset\.ask\)/); assert.match(room, /subject\(\{word:word\.slice\(0,100\),space:first\|\|line\.dataset\.space,alone:true\}\)/);
});
test("a model of Zvi opens standing in the room of shapes, and the gate of Ahavat Torah leads to the book", () => {
  assert.ok(room.includes('{...Pt,gat17:!0,word8:c,zvi17:a,form17:"faces"')); assert.ok(room.includes('I(a===1?"h:room:ahavat"'));
});
test("the calculators have one bar of doors: the open rooms of their family, and the calculator receives the expression and the method", () => {
  const bar = at("src/components/heichal/HallFamily2029.jsx"); assert.match(hall, /<HallFamily2029 at=\{id20\}/); assert.doesNotMatch(bar, /"(gematria|gatam|math)"/, "no second list of rooms");
  assert.match(bar, /URLSearchParams\(\{ q: counted\.expression, \.\.\.\(counted\.method \? \{ m: counted\.method \}/);
});
test("the signs are the calculator's own, checked before they are drawn, and a method without one keeps its name", () => {
  assert.match(seals, /import \{ MethodSymbol \} from "\.\.\/gematria2029\/RoyalMethods2029\.jsx"/); assert.doesNotMatch(seals, /["'][Mm]\s?\d+[ ,.\d-]+/);
  assert.match(room, /event\.source!==parent\|\|parent===window\|\|event\.data\?\.kind!=='hall-seals'/); assert.ok(room.includes("/^[MLHVCSQTAZ\\d\\s.,-]+$/i.test(s.d)"));
  for (const page of [hall, lab]) { assert.match(page, /import\("[^"]*methodSeals\.js"\)/, "the signs are loaded only with the room"); assert.match(page, /foundation ?\+ ?writing ?\+ ?scroll/); }
});
test("each room of the Hall opens in a new frame, so one step back leaves one room", () => assert.match(hall, /<iframe key=\{activity\} ref=\{frame\}/));

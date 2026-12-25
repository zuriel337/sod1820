// The room "אותיות וחתכים" as a scroll (ZURIEL 25.12.2026): it wears the calculator's signs, says the number of every cut from the room's own calculation, and changes no value.
import test from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const at = f => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const room = at("public/royal337/heichal-v20.html"), look = at("src/components/heichal/scroll337.css"), seals = at("src/components/heichal/methodSeals.js");
const hall = at("src/pages/Heichal2029Page.jsx"), lab = at("src/components/heichal/methods/LabFrame.jsx");

test("the scroll stands only around the letters, and the room of shapes stays open", () => {
  assert.equal(room.split('<div class="${e.gat17?"open337":"scroll337"}">').length, 2);
  for (const rule of look.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(?:^|[}{])\s*(html[^{]*)\{/g)) assert.match(rule[1], /scroll337/, rule[1]);
});
test("the number of a cut is the number the room gives when it is opened, never a second calculation", () => {
  assert.ok(room.includes("num(t.gat17?0:Jt({...t,ids8:o[g].ids},e).n)"), "a cut uses the room's own reading");
  assert.ok(room.includes('+num(e.whole)'), "the whole expression uses the room's own total");
});
test("the signs are the calculator's own, checked before they are drawn, and a method without one keeps its name", () => {
  assert.match(seals, /import \{ MethodSymbol \} from "\.\.\/gematria2029\/RoyalMethods2029\.jsx"/); assert.doesNotMatch(seals, /["'][Mm]\s?\d+[ ,.\d-]+/);
  assert.match(room, /event\.source!==parent\|\|parent===window\|\|event\.data\?\.kind!=='hall-seals'/); assert.ok(room.includes("/^[MLHVCSQTAZ\\d\\s.,-]+$/i.test(s.d)"));
  for (const page of [hall, lab]) { assert.match(page, /import\("[^"]*methodSeals\.js"\)/, "the signs are loaded only with the room"); assert.match(page, /foundation ?\+ ?writing ?\+ ?scroll/); }
});
test("each room of the Hall opens in a new frame, so one step back leaves one room", () => assert.match(hall, /<iframe key=\{activity\} ref=\{frame\}/));

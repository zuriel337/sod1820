// The bodies of a research, on the places of the walk behind the gate. As in the book's own bodies, every size is a count: a stone for every one of the
// value, a letter for every place of the triangle, a stone for every one of the number on its own factors, a window for every chapter, a drum for every
// stage of the check. A body is { group, tall, parts, set(t) } with t = 0 whole, 1 apart.
import * as THREE from "three";
import { LAMPS, canvasOf, clamp, ease, letterFace, lit, mix, sheet } from "../../books2029/royal/walk/matter.js";
import { SIZE, plan } from "../../../lib/research/textMethods2029/palace.js";
export { createWalk } from "../../books2029/royal/walk/walkScene.js";
// The chapter comes with the bodies of the walk: a chunk of its own made the bundler put its helpers in one more opening file for every page.
export { createChamber } from "./chamberScene.js";
const sign = (air, text, tint, tall) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(tall, tall), lit(air, { map: sheet(canvasOf(256, 256, (g, w) => { g.font = `800 ${text.length > 1 ? Math.min(150, 420 / text.length) : 200}px ${letterFace}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(text, w / 2, w * .54); })), tint, self: .5, clear: true, side: THREE.DoubleSide })); m.renderOrder = 4; return m; };
const MANY = 6000;

/** A stone for every one of the value. Each letter is a band of its own, and apart they rise from one another with the letter beside its stones. */
const value = ({ letters, total }) => (air, lamp) => {
  const group = new THREE.Group(), stones = Math.min(MANY, total), each = Math.ceil(total / MANY), round = clamp(Math.round(Math.sqrt(stones * 1.15)), 7, 64), courses = Math.ceil(stones / round), high = Math.min(.16, 2.1 / courses), r = clamp(round * high * .3, .3, .62), one = new THREE.Object3D(), block = new THREE.BoxGeometry(r * Math.PI * 2 / round * .9, high * .88, .11), bands = []; let at = 0;
  // Built from the floor up, so the last letter is laid first and the word is read from the top down.
  [...letters].reverse().forEach(([letter, n], b) => { const count = Math.max(1, Math.round(n / each)), band = new THREE.Group(), m = new THREE.InstancedMesh(block, lit(air, { tint: lamp.tones[b % lamp.tones.length], shine: .25 }), count), first = at; for (let i = 0; i < count; i++, at++) { const course = Math.floor(at / round), a = -(at % round + course % 2 * .5) / round * Math.PI * 2 + Math.PI / 2; one.position.set(Math.cos(a) * r, high * (course + .5), Math.sin(a) * r); one.rotation.set(0, -a + Math.PI / 2, 0); one.updateMatrix(); m.setMatrixAt(i, one.matrix); } m.frustumCulled = false; band.add(m); if (letter) { const s = sign(air, letter, lamp.ink, .44), mid = high * ((first + at) / 2 / round + .3); s.position.set(r + .42, mid, .1); s.userData.y = mid; band.add(s); band.userData.sign = s; } group.add(band); bands.push(band); });
  const tall = courses * high, lift = letters.length > 1 ? Math.min(.42, 1.5 / letters.length) : 0; let below = -9; bands.forEach(b => { const s = b.userData.sign; if (s) { s.userData.whole = Math.max(s.userData.y, below + .34); below = s.userData.whole; } });
  return { group, tall, set: t => { bands.forEach((b, i) => { b.position.y = i * lift * ease(t); const s = b.userData.sign; if (s) s.position.y = mix(s.userData.whole, s.userData.y, ease(t)); }); group.scale.setScalar(mix(1, .8, ease(t))); } };
};
/** The letters on the triangle of גת״ם, right to left in the order of the source. A letter stands out from the wall by its value; an empty place stays flat. Apart, every row leaves with its sum. */
const shape = ({ rows, empty }) => (air, lamp) => {
  const group = new THREE.Group(), n = rows.length, w = Math.min(.5, 2.5 / n), lines = [], deep = v => .05 + v / 400 * .55, plate = lit(air, { tint: lamp.stone, shine: .15 }), ink = lamp === LAMPS.dark ? "#1b1440" : "#fffaf0";
  rows.forEach(({ row, sum }, i) => {
    const line = new THREE.Group(), wide = i + 1, blank = i === n - 1 ? empty : 0, y = (n - i - .5) * w, x = j => ((wide - 1) / 2 - j) * w; line.position.y = y;
    row.forEach(([letter, v], j) => { const d = deep(v), m = new THREE.Mesh(new THREE.BoxGeometry(w * .9, w * .9, d), lit(air, { tint: lamp.tones[i % lamp.tones.length], shine: .3 })); m.position.set(x(j), 0, d / 2); line.add(m); const s = sign(air, letter, ink, w * .8); s.position.set(x(j), 0, d + .012); line.add(s); });
    for (let j = row.length; j < row.length + blank; j++) { const m = new THREE.Mesh(new THREE.BoxGeometry(w * .9, w * .9, .02), plate); m.position.set(x(j), 0, .01); line.add(m); }
    const total = sign(air, String(sum), lamp.gold, Math.max(.34, w * .9)); total.position.set(-(wide / 2 * w + .3), 0, .1); total.visible = false; line.add(total); line.userData = { y, total }; group.add(line); lines.push(line);
  });
  return { group, tall: n * w, set: t => { const e = ease(t); lines.forEach((l, i) => { l.position.y = l.userData.y + (n - 1 - i) * Math.min(.16, .8 / n) * e; l.position.z = i * Math.min(.14, .7 / n) * e; l.userData.total.visible = t > .35; }); group.scale.setScalar(mix(1, .84, e)); } };
};
/** The number on its own sides: a block when its factors allow one, and a ring when one side is too long. A prime is one ring, and nothing divides it. Above MANY a course is one slab. */
const number = ({ total, sides: [a, b, c] }) => (air, lamp) => {
  const group = new THREE.Group(), layers = [], ring = a > 8 * b, one = new THREE.Object3D(), each = total <= MANY, high = ring ? b : c, s = ring ? Math.min(.34, 1.7 / b) : Math.min(.3, 2.2 / a, 1.9 / high), r = 1;
  for (let y = 0; y < high; y++) {
    const layer = new THREE.Group(), skin = lit(air, { tint: lamp.tones[y % lamp.tones.length], shine: .3 }); let m;
    if (ring) { const step = Math.PI * 2 / a, count = each ? a * c : 0; if (count) { m = new THREE.InstancedMesh(new THREE.BoxGeometry(Math.max(.002, step * r * .82), s * .9, .12), skin, count); for (let i = 0; i < count; i++) { const at = (i % a) * step, far = r - Math.floor(i / a) * .16; one.position.set(Math.cos(at) * far, 0, Math.sin(at) * far); one.rotation.set(0, Math.PI / 2 - at, 0); one.updateMatrix(); m.setMatrixAt(i, one.matrix); } } else { m = new THREE.Mesh(new THREE.TorusGeometry(r, .07, 12, 96), skin); m.rotation.x = Math.PI / 2; } }
    else if (each) { m = new THREE.InstancedMesh(new THREE.BoxGeometry(s * .86, s * .86, s * .86), skin, a * b); for (let i = 0; i < a * b; i++) { one.position.set(((a - 1) / 2 - i % a) * s, 0, ((b - 1) / 2 - Math.floor(i / a)) * s); one.updateMatrix(); m.setMatrixAt(i, one.matrix); } }
    else m = new THREE.Mesh(new THREE.BoxGeometry(a * s, s * .8, b * s), skin);
    m.frustumCulled = false; layer.add(m); layer.position.y = (y + .5) * s; layer.userData.y = layer.position.y; group.add(layer); layers.push(layer);
  }
  group.rotation.y = ring ? 0 : -.5; if (ring) group.rotation.x = .28;
  return { group, tall: Math.max(.9, high * s), set: t => { const lift = Math.min(.34, 1.3 / high) * ease(t); layers.forEach((l, i) => { l.position.y = l.userData.y + i * lift; }); group.scale.setScalar(mix(1, .82, ease(t))); } };
};
/** The 929 chapters as the palace is planned in the drawing: a stone for each, forward and lit where the subject stands. Apart, the three parts of the Tanakh leave one another. */
const chapters = ({ lit: on, both }) => (air, lamp) => {
  const p = plan(true), k = 2.9 / p.W, group = new THREE.Group(), one = new THREE.Object3D(), of = i => (i < 187 ? 0 : i < 567 ? 1 : 2), wings = [0, 1, 2].map(() => new THREE.Group()), box = new THREE.BoxGeometry(.8, .8, .6), all = Array.from({ length: SIZE }, (_, i) => i);
  wings.forEach((wing, w) => { for (const [pick, tint, self, deep] of [[i => !on.has(i), lamp === LAMPS.dark ? lamp.stone : lamp === LAMPS.light ? "#8fa6da" : "#a98a5c", 0, 0], [i => on.has(i) && !both.has(i), lamp.gold, .42, .5], [i => both.has(i), lamp.people, .5, 1.1]]) { const list = all.filter(i => of(i) === w && pick(i)); if (!list.length) continue; const m = new THREE.InstancedMesh(box, lit(air, { tint, self, shine: .3 }), list.length); list.forEach((i, n) => { one.position.set((p.spots[i][0] - p.W / 2) * k, (p.H - p.spots[i][1]) * k, deep * k); one.scale.set(k, k, k * (1 + deep)); one.updateMatrix(); m.setMatrixAt(n, one.matrix); }); m.frustumCulled = false; wing.add(m); } group.add(wing); });
  return { group, tall: p.H * k, set: t => { wings.forEach((w, i) => { w.position.set(0, (1 - i) * .16 * ease(t), (i - 1) * .75 * ease(t)); }); group.scale.setScalar(mix(1, .82, ease(t))); } };
};
/** A column for every result and a drum for every stage of its check. Gold passed, dark is an answer against it, a thin drum was not asked, an open ring waits for a person. */
const checks = ({ results }) => (air, lamp) => {
  const group = new THREE.Group(), n = results.length, gap = Math.min(.62, 2.3 / Math.max(1, n)), r = gap * .36, drums = [], gold = lit(air, { tint: lamp.gold, self: .22, shine: .6 }), dark = lit(air, { tint: lamp.people, self: -.12, shine: .1 }), stone = lit(air, { tint: lamp.stone, shine: .2 }), tube = new THREE.TorusGeometry(r * .92, r * .13, 10, 36);
  results.forEach((stages, i) => { let y = 0; stages.forEach((s, j) => { const h = s === "none" ? .05 : .2, m = s === "waits" ? new THREE.Mesh(tube, gold) : new THREE.Mesh(new THREE.CylinderGeometry(r * (s === "none" ? .7 : 1), r * (s === "none" ? .7 : 1.04), h, 28), s === "pass" ? gold : s === "none" ? stone : dark); if (s === "waits") m.rotation.x = Math.PI / 2; m.position.set(((n - 1) / 2 - i) * gap, y + h / 2, 0); m.userData = { y: m.position.y, j }; y += h + .03; group.add(m); drums.push(m); }); });
  return { group, tall: 1.6, set: t => { drums.forEach(m => { m.position.y = m.userData.y + m.userData.j * .11 * ease(t); }); group.scale.setScalar(mix(1, .8, ease(t))); } };
};
/** What was found, as the makers the walk asks for, in the order of its stops. Before a subject is given the places stand empty. */
export const bodiesOf = said => [["value", said?.value ? value(said.value) : null], ["shape", said?.shape ? shape(said.shape) : null], ["number", said?.number ? number(said.number) : null], ["chapters", said ? chapters(said) : null], ["checks", said?.results?.length ? checks(said) : null]].map(([id, make]) => [id, make || (() => ({ group: new THREE.Group(), tall: 1, set() {} }))]);

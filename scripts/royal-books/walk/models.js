// Six structures of the book as bodies that can be walked around and taken apart. Every size is a count read from the museum's own data.
// A model is { group, tall, parts: [{ id, name, note }], set(t) } with t = 0 whole, 1 apart.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { AHAVAT_VOICE_BOOKS, AHAVAT_VOICE_PORTIONS } from "../../../src/data/ahavatTorahVoices2029.js";
import { canvasOf, ease, lit, mix, pictureOf, raw, sheet } from "./matter.js";
const he = n => Number(n).toLocaleString("he-IL"), BOOKS = ["בראשית", "שמות", "ויקרא", "במדבר", "דברים"];
const tint = (geometry, hex) => { const c = raw(hex), n = geometry.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.x, c.y, c.z], i * 3); geometry.setAttribute("aTint", new THREE.BufferAttribute(a, 3)); return geometry; };
const box = (w, h, d, x, y, z, hex) => tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex);
const joined = (air, list, more = {}) => new THREE.Mesh(mergeGeometries(list), lit(air, { tinted: true, shine: .2, ...more }));
// Parts move in their order, each starting while the one before it is still on its way.
const staged = (t, i, n) => { const w = 2 / (n + 1); return ease(t, i * w / 2, i * w / 2 + w); };

export function tower(air, lamp, room) {
  const group = new THREE.Group(), counts = [0, 0, 0, 0, 0], of = room.names.map(n => room.parashot[n.parasha].book); of.forEach(b => counts[b]++);
  const block = new THREE.BoxGeometry(.118, .027, .1), meshes = counts.map((n, b) => { const m = new THREE.InstancedMesh(block, lit(air, { tint: lamp.tones[b], shine: .18 }), n); m.userData.n = 0; group.add(m); return m; }), one = new THREE.Object3D();
  of.forEach((b, i) => { const course = Math.floor(i / 26), a = -(i % 26 + (course % 2) * .5) / 26 * Math.PI * 2 + Math.PI / 2, r = .56 - course * .0022; one.position.set(Math.cos(a) * r, .016 + course * .031, Math.sin(a) * r); one.rotation.set(0, -a + Math.PI / 2, 0); one.updateMatrix(); meshes[b].setMatrixAt(meshes[b].userData.n++, one.matrix); });
  const core = new THREE.Mesh(new THREE.CylinderGeometry(.36, .505, 2.16, 40), lit(air, { tint: lamp.stone })); core.position.y = 1.08; group.add(core);
  return { group, tall: 2.2, parts: counts.map((n, b) => ({ id: b, name: BOOKS[b], note: `${he(n)} פעמים`, mesh: meshes[b] })), set: t => { meshes.forEach((m, b) => { m.position.y = b * .2 * staged(t, 4 - b, 5); }); core.visible = t < .02; group.scale.setScalar(mix(1, .78, ease(t))); } };
}
export function shin(air, lamp, room) {
  const at = room.forms.indexOf("שׁ"), list = room.parashot.map((p, i) => ({ i, book: p.book, n: p.counts[at] })), group = new THREE.Group(), bars = [], per = [0, 0, 0, 0, 0], tall = 1.7 / 506, wide = .165; let lost;
  for (const p of list) { const col = per[p.book]++, x = (5.5 - col) * wide, z = (p.book - 2) * .3; if (p.i === 17) { bars.push(box(.115, 87 * tall, .115, x, 87 * tall / 2, z, lamp.ink)); lost = new THREE.Mesh(new THREE.BoxGeometry(.115, 200 * tall, .115), lit(air, { tint: lamp.gold, self: .5, shine: 1 })); lost.position.set(x, 187 * tall, z); lost.userData.y = 187 * tall; } else bars.push(box(.115, p.n * tall, .115, x, p.n * tall / 2, z, lamp.tones[p.book])); }
  const city = joined(air, bars), ground = new THREE.Mesh(new THREE.BoxGeometry(2.15, .04, 1.62), lit(air, { tint: lamp.stone })); ground.position.y = -.02; group.add(city, ground, lost);
  return { group, tall: 1.75, parts: [{ id: 0, name: "מה שנדפס", note: "87 במשפטים" , mesh: city }, { id: 1, name: "הר׳ שנשמטה", note: "200", mesh: lost }], set: t => { lost.position.y = lost.userData.y + ease(t) * .62; } };
}
const CLASSES = [["השם", "דברי ה׳"], ["תורה", "לשון התורה"], [null, "כל שאר הדוברים"]];
export const thirds = unit => { const [g, t] = ["השם", "תורה"].map(name => unit.rows.filter(r => r.speaker === name).reduce((n, r) => n + r.words, 0)), all = unit.rows.reduce((n, r) => n + r.words, 0); return [g, t, all - g - t]; };
export function voices(air, lamp) {
  const group = new THREE.Group(), hues = [lamp.gold, lamp.tones[4], lamp.people], sets = [[], [], []], units = AHAVAT_VOICE_PORTIONS, h = 2.15 / units.length;
  units.forEach((u, i) => { const three = thirds(u), all = three[0] + three[1] + three[2], r = Math.sqrt(all) * .0168; let a = Math.PI / 2; three.forEach((n, c) => { if (!n) return; const len = n / all * Math.PI * 2; sets[c].push(tint(new THREE.CylinderGeometry(r, r, h * .8, Math.max(2, Math.ceil(len * 8)), 1, false, a, len).translate(0, 2.15 - (i + .5) * h, 0), hues[c])); a += len; }); });
  const meshes = sets.map(s => joined(air, s, { side: THREE.DoubleSide, shine: .2 })); group.add(...meshes); const sums = [0, 1, 2].map(c => units.reduce((n, u) => n + thirds(u)[c], 0));
  return { group, tall: 2.2, parts: CLASSES.map(([, name], i) => ({ id: i, name, note: `${he(sums[i])} תיבות`, mesh: meshes[i] })), set: t => { meshes.forEach((m, c) => { const k = staged(t, c, 3); m.position.x = [-.78, .0, .78][c] * k; m.position.z = [0, .3, 0][c] * k; }); group.scale.setScalar(mix(1, .74, ease(t))); } };
}
export function silence(air, lamp, room) {
  const group = new THREE.Group(), ridges = [], tall = 1.8 / 17120, starts = [0, 1, 2, 3, 4].map(b => room.starts[room.parashot.find(p => p.book === b).from]), ends = [...starts.slice(1), room.letters.length];
  for (let b = 0; b < 5; b++) { const shape = new THREE.Shape(), span = ends[b] - starts[b], X = at => 1.05 - (at - starts[b]) / span * 2.1; shape.moveTo(1.05, 0); let before = null;
    for (const n of room.names) { if (n.at < starts[b] || n.at >= ends[b]) { if (n.at < starts[b]) before = n.at; continue; } const from = Math.max(starts[b], before ?? 0), gap = n.at - (before ?? 0) - (before == null ? 0 : 4); if (gap > 120) { shape.lineTo(X(from), .015); shape.lineTo(X((from + n.at) / 2), Math.max(.015, gap * tall)); shape.lineTo(X(n.at), .015); } before = n.at; }
    shape.lineTo(-1.05, 0); const ridge = new THREE.Mesh(tint(new THREE.ExtrudeGeometry(shape, { depth: .1, bevelEnabled: false }), lamp.tones[b]), lit(air, { tinted: true, shine: .3 })); ridge.position.z = (b - 2) * .34; ridge.userData.z = ridge.position.z; ridges.push(ridge); group.add(ridge); }
  return { group, tall: 1.8, parts: ridges.map((mesh, b) => ({ id: b, name: BOOKS[b], note: "", mesh })), set: t => ridges.forEach(r => { r.position.z = r.userData.z * (1 + ease(t) * 1.1); }) };
}
export function sapphire(air, lamp, room) {
  const side = 553, group = new THREE.Group(), deep = raw(lamp.tones[4]).multiplyScalar(255), field = document.createElement("canvas"), names = document.createElement("canvas"); field.width = field.height = names.width = names.height = side;
  const g = field.getContext("2d"), im = g.createImageData(side, side), q = names.getContext("2d"), gm = q.createImageData(side, side), gold = raw(lamp.gold).multiplyScalar(255);
  for (let i = 0; i < room.letters.length; i++) { const x = side - 1 - i % side, y = Math.floor(i / side), k = (y * side + x) * 4, v = .42 + (room.letters.charCodeAt(i) - 1488) / 26 * .5; im.data.set([deep.x * v, deep.y * v, deep.z * v, 255], k); }
  for (const n of room.names) for (let j = 0; j < 4; j++) { const i = n.at + j, x = side - 1 - i % side, y = Math.floor(i / side); for (const dy of [0, 1]) if (y + dy < side) gm.data.set([gold.x, gold.y, gold.z, 255], ((y + dy) * side + x) * 4); }
  g.putImageData(im, 0, 0); q.putImageData(gm, 0, 0);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(2, 2, .05), [0, 1, 2, 3, 4, 5].map(i => lit(air, i === 4 ? { map: sheet(field), shine: 1.2 } : { tint: lamp.tones[4], shine: 1 }))), veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lit(air, { map: sheet(names), self: .55, clear: true, side: THREE.DoubleSide })); plate.position.y = 1.06; veil.position.set(0, 1.06, .03); group.add(plate, veil); group.rotation.x = -.12;
  return { group, tall: 2.1, parts: [{ id: 0, name: "כל אותיות התורה", note: he(room.letters.length), mesh: plate }, { id: 1, name: "השם", note: "1,820 פעמים", mesh: veil }], set: t => { veil.position.z = .03 + ease(t) * .75; } };
}
// The book itself, lying on its back: seven divisions, each as thick as its pages.
export const DIVISIONS = [
  { id: "opening", name: "שער הספר", from: 1, to: 8, leaf: 6, lens: "tower", see: "המגדל: 1,820 פעמים השם" },
  { id: "families", name: "משפחות של 1,820", from: 9, to: 24, leaf: 16, lens: "builds", see: "הבניינים: צירופים שמגיעים ל־1,820" },
  { id: "roots", name: "הקולות והשורשים", from: 25, to: 34, leaf: 25, lens: "voices", see: "הקולות: מי מדבר בתורה, וכמה" },
  { id: "letters", name: "האותיות", from: 35, to: 43, leaf: 40, lens: "case", see: "תיבת הסדר: כל אות בכל פרשה" },
  { id: "systems", name: "חידושים על הפרשות", from: 44, to: 68, leaf: 46, page: 46, see: "לקרוא בעמוד 46" },
  { id: "moses", name: "משה, מצוות ושרשראות", from: 69, to: 80, leaf: 69, lens: "sieve", see: "הנפה: איך סופרים 248 עשיות" },
  { id: "closing", name: "הסיום ולוח התיקונים", from: 81, to: 99, leaf: 99, page: 99, see: "לקרוא בעמוד 99" },
];
const leaves = import.meta.glob("./art/leaf-*.webp", { eager: true, query: "?url", import: "default" });
export function book(air, lamp, _room, coverMap) {
  const group = new THREE.Group(), W = 1.32, D = 1.7, per = .0052, gap = .235, parts = []; let y = .03;
  const board = up => { const plain = lit(air, { tint: "#20368c", shine: .8 }), m = new THREE.Mesh(new THREE.BoxGeometry(W + .07, .03, D + .07), [0, 1, 2, 3, 4, 5].map(i => (up && i === 2 && coverMap ? lit(air, { map: coverMap, shine: 1.6 }) : plain))); group.add(m); return m; };
  const back = board(false); back.position.y = .015; const edge = sheet(canvasOf(64, 128, (g, w, h) => { g.fillStyle = "#f1e2bd"; g.fillRect(0, 0, w, h); for (let i = 0; i < h; i += 4) { g.fillStyle = i % 8 ? "#d8c08a" : "#c3a768"; g.fillRect(0, i, w, 1.6); } }));
  [...DIVISIONS].reverse().forEach((d, i) => { const h = (d.to - d.from + 1) * per, side = lit(air, { map: edge }), top = lit(air, { tint: "#f6ead0" }), m = new THREE.Mesh(new THREE.BoxGeometry(W, h - .006, D), [side, side, top, side, side, side]); m.position.y = y + h / 2; m.userData = { y: y + h / 2, up: i + 1 }; y += h; group.add(m); parts.unshift({ id: d.id, name: d.name, note: `עמודים ${d.from}–${d.to}`, mesh: m });
    pictureOf(leaves[`./art/leaf-${d.leaf}.webp`]).then(im => { if (!group.userData.gone) { m.material[2] = lit(air, { map: sheet(im), tint: "#fbf0d8" }); group.userData.ask?.(); } }, () => {}); });
  const front = board(true); front.position.y = y + .015; group.rotation.x = .5; group.userData.lie = true;
  return { group, tall: 1.4, parts, set: t => { parts.forEach(({ mesh }) => { mesh.position.y = mesh.userData.y + mesh.userData.up * gap * staged(t, 7 - mesh.userData.up, 8); }); const k = staged(t, 0, 8); front.position.y = y + .015 + k * gap * 8.4; front.position.z = -k * .5; group.scale.setScalar(mix(1, .7, ease(t))); group.rotation.x = mix(.5, .3, ease(t)); } };
}
// The whole Torah as he divides it: one cube of words, three voices, five books in each.
export function cube(air, lamp) {
  const group = new THREE.Group(), hues = [lamp.gold, lamp.tones[4], lamp.people], units = AHAVAT_VOICE_BOOKS, sums = [0, 1, 2].map(c => units.reduce((n, u) => n + thirds(u)[c], 0)), all = sums[0] + sums[1] + sums[2], S = 1.5, cells = [], parts = []; let x = S / 2;
  sums.forEach((sum, c) => { const w = sum / all * S; let y = S; const three = new THREE.Group(); group.add(three); units.forEach((u, b) => { const n = thirds(u)[c], h = n / sum * S, m = new THREE.Mesh(new THREE.BoxGeometry(w - .006, Math.max(.004, h - .008), S), lit(air, { tint: hues[c], shine: .2 })); m.position.set(x - w / 2, y - h / 2, 0); m.userData = { x: x - w / 2, y: y - h / 2, c, b }; y -= h; cells.push(m); three.add(m); }); x -= w; parts.push({ id: c, name: CLASSES[c][1], note: `${he(sum)} תיבות`, mesh: three, books: units.map((u, b) => [BOOKS[b], thirds(u)[c]]) }); });
  return { group, tall: 1.6, parts, set: t => { const out = ease(t, 0, .55), up = ease(t, .4, 1); cells.forEach(m => { m.position.x = m.userData.x + (1 - m.userData.c) * .34 * out; m.position.y = m.userData.y + (2 - m.userData.b) * .15 * up; }); group.scale.setScalar(mix(1, .8, ease(t))); group.position.y = .3 * up * .8; } };
}

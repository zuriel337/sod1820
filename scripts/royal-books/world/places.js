// The places of the valley as bodies. Each is drawn from the relations it stands for: as many boughs as topics, as many books as
// books, as high a stone as there are documents. A place is { group, wide, tall, at } in its own metres.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { canvasOf, coverOf, letterFace, lit, mix, raw, sheet, word } from "../walk/matter.js";
const seeded = (n = 7) => () => (n = (n * 16807) % 2147483647) / 2147483647, V = (...a) => new THREE.Vector3(...a);
const tint = (g, hex, k = 1) => { const c = raw(hex).multiplyScalar(k), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.x, c.y, c.z], i * 3); g.setAttribute("aTint", new THREE.BufferAttribute(a, 3)); return g; };
const box = (w, h, d, x, y, z, hex, k) => tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed(), hex, k), drum = (r0, r1, h, x, y, z, hex, n = 28) => tint(new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y, z).toNonIndexed(), hex);
const joined = (air, list, more = {}) => new THREE.Mesh(mergeGeometries(list), lit(air, { tinted: true, shine: .25, ...more }));
const plane = (air, canvas, w, h, x, y, z, more = {}) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit(air, { map: sheet(canvas), clear: true, ...more })); m.position.set(x, y, z); return m; };
const steps = (lamp, r, n = 3, h = .34) => Array.from({ length: n }, (_, i) => drum(r - i * .7, r - i * .7 + .08, h, 0, h * (i + .5), 0, lamp.stone, 48));
// A column with a swelling, a foot and a head.
const column = (h, r, x, y, z, hex) => tint(new THREE.LatheGeometry([[r * 1.5, 0], [r * 1.5, h * .03], [r * 1.12, h * .05], [r * 1.04, h * .3], [r * .86, h * .9], [r * 1.05, h * .925], [r * 1.5, h * .965], [r * 1.5, h]].map(p => new THREE.Vector2(...p)), 20).translate(x, y, z).toNonIndexed(), hex);
const fit = (g, text, w, size, weight = 700) => { g.font = `${weight} ${size}px ${letterFace}`; const m = g.measureText(text).width; if (m > w) g.font = `${weight} ${size * w / m}px ${letterFace}`; };
const wrap = (g, text, w) => { const out = []; for (const one of text.split(" ")) { const line = out.length ? `${out.at(-1)} ${one}` : one; if (out.length && g.measureText(line).width <= w) out[out.length - 1] = line; else out.push(one); } return out; };

function limb(points, r0, r1, sides = 7, parts = 10) {
  const curve = new THREE.CatmullRomCurve3(points), tube = new THREE.TubeGeometry(curve, parts, 1, sides), p = tube.attributes.position, v = V(), c = V();
  for (let i = 0; i <= parts; i++) { curve.getPointAt(i / parts, c); const r = mix(r0, r1, Math.pow(i / parts, .8)); for (let k = 0; k <= sides; k++) { const n = i * (sides + 1) + k; v.fromBufferAttribute(p, n).sub(c).multiplyScalar(r).add(c); p.setXYZ(n, v.x, v.y, v.z); } }
  tube.computeVertexNormals(); return tube.toNonIndexed();
}
// One bough for every relation. A registered relation ends in a sapphire set in gold; a shared number ends in a plain gold bud.
export function tree(air, lamp, { items }) {
  const roll = seeded(19 + items.length), n = Math.max(1, items.length), tall = 7.5 + Math.min(n, 9) * 1.05, group = new THREE.Group(), wood = [], leaves = [], ends = [], top = tall * .62;
  wood.push(limb([V(0, -.2, 0), V(.18, top * .3, .1), V(-.14, top * .66, 0), V(.05, top, 0)], .34 + n * .07, .16 + n * .025, 11, 16));
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + .3; wood.push(limb([V(Math.cos(a) * .1, .7, Math.sin(a) * .1), V(Math.cos(a) * .7, .2, Math.sin(a) * .7), V(Math.cos(a) * (1.5 + n * .1), -.12, Math.sin(a) * (1.5 + n * .1))], .2 + n * .02, .04, 6, 6)); }
  items.forEach((item, i) => {
    const s = i % 2 ? -1 : 1, level = n < 2 ? .6 : i / (n - 1), from = mix(top * .5, top * .98, level), out = mix(tall * .36, tall * .1, Math.pow(level, 1.5)) * (n < 2 ? .55 : 1), end = V(s * out, mix(tall * .56, tall * .94, level), (roll() - .3) * 1.9), start = V(0, from, 0), mid = V(s * out * .5, mix(from, end.y, .42) + .1, end.z * .5); if (n > 1 && i === n - 1 && n % 2) end.x *= .2;
    wood.push(limb([start, mid, end], .1 + n * .013, .045)); ends.push({ id: item.id, at: end, registered: item.relation === "registered" });
    for (let k = 0; k < 6; k++) { const t = .45 + k * .11, b = new THREE.CatmullRomCurve3([start, mid, end]).getPoint(Math.min(1, t)), a = roll() * Math.PI * 2, tip = b.clone().add(V(Math.cos(a) * 1.05, .35 + roll() * .8, Math.sin(a) * .95)); wood.push(limb([b, b.clone().lerp(tip, .5).add(V(0, .12, 0)), tip], .045, .016, 5, 5)); for (let q = 0; q < 46; q++) leaves.push(tip.clone().add(V((roll() - .5) * 1.7, (roll() - .5) * 1.1, (roll() - .5) * 1.5))); }
  });
  const bark = new THREE.Mesh(mergeGeometries(wood), lit(air, { tint: lamp.bark, shine: .35, self: lamp.dim })), leaf = new THREE.BufferGeometry(); leaf.setAttribute("position", new THREE.Float32BufferAttribute([0, -.15, 0, .075, 0, .02, 0, .17, 0, -.075, 0, .02], 3)); leaf.setAttribute("normal", new THREE.Float32BufferAttribute([0, .3, 1, .3, .3, 1, 0, .5, 1, -.3, .3, 1], 3)); leaf.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); leaf.setIndex([0, 1, 2, 0, 2, 3]);
  const crown = new THREE.InstancedMesh(leaf, lit(air, { side: THREE.DoubleSide, self: lamp.leafSelf, shine: .6 }), leaves.length), one = new THREE.Object3D(), tone = new THREE.Color(); leaves.forEach((p, i) => { one.position.copy(p); one.rotation.set(roll() * 1.6 - .8, roll() * 6.3, roll() * 6.3); one.scale.setScalar(.8 + roll() * .9); one.updateMatrix(); crown.setMatrixAt(i, one.matrix); const c = raw(lamp.leaves[Math.floor(roll() * lamp.leaves.length)]); crown.setColorAt(i, tone.setRGB(c.x, c.y, c.z, THREE.LinearSRGBColorSpace)); });
  group.add(bark, crown); const buds = ends.map(e => { const hold = new THREE.Group(); hold.position.copy(e.at); hold.userData.item = e.id; const gold = new THREE.Mesh(new THREE.TorusGeometry(.36, .065, 10, 28), lit(air, { tint: lamp.gold, self: .5, shine: 1.4 })), stone = new THREE.Mesh(new THREE.SphereGeometry(.31, 20, 14).scale(1, 1, .55), lit(air, { tint: e.registered ? lamp.sapphire : lamp.gold, self: e.registered ? .45 : .38, shine: 2.2 })); hold.add(gold, stone); group.add(hold); return hold; });
  return { group, tall, wide: n < 2 ? 5.5 : tall * .92, buds };
}
// The number, cut into a standing stone. The expressions that equal it stand beside it, each on a stone of its own.
export function number(air, lamp, { value, sides = [] }) {
  const group = new THREE.Group(), w = 5.4, h = 7.2, r = w / 2, stone = new THREE.Shape(); stone.moveTo(-r, 0); stone.lineTo(-r, h - r); stone.absarc(0, h - r, r, Math.PI, 0, true); stone.lineTo(r, 0); stone.lineTo(-r, 0);
  const body = tint(new THREE.ExtrudeGeometry(stone, { depth: 1, bevelEnabled: true, bevelSize: .09, bevelThickness: .09, bevelSegments: 2, curveSegments: 28 }).translate(0, .95, -.5), lamp.stone), rim = tint(new THREE.TorusGeometry(r - .34, .055, 8, 40, Math.PI).translate(0, h - r + .95, .62).toNonIndexed(), lamp.gold), parts = [...steps(lamp, 5.4), body, rim, box(.11, h - r - .5, .11, -(r - .34), .95 + (h - r + .5) / 2, .62, lamp.gold), box(.11, h - r - .5, .11, r - .34, .95 + (h - r + .5) / 2, .62, lamp.gold)];
  sides.slice(0, 2).forEach((_, i) => parts.push(box(2.3, 3.4, .6, (i ? -1 : 1) * 4.35, .34 + 1.7, 1.1, lamp.stone, .96)));
  group.add(joined(air, parts)); const text = Number(value).toLocaleString("en-US"), sign = word(text, { size: 220, color: "#ffffff", weight: 800, pad: .1 }), nw = Math.min(4.3, 2.1 * sign.ratio); group.add(plane(air, sign.canvas, nw, nw / sign.ratio, 0, 4.5, .64, { tint: lamp.carve, self: lamp.carveSelf }));
  sides.slice(0, 2).forEach((phrase, i) => { const c = canvasOf(420, 620, (g, W, H) => { g.textAlign = "center"; g.textBaseline = "middle"; g.direction = "rtl"; g.fillStyle = "#fff"; g.font = `700 92px ${letterFace}`; const lines = wrap(g, phrase, W - 40); lines.forEach((l, k) => { fit(g, l, W - 30, 92); g.fillText(l, W / 2, H / 2 + (k - (lines.length - 1) / 2) * 104); }); }); group.add(plane(air, c, 2.1, 3.1, (i ? -1 : 1) * 4.35, 2.05, 1.43, { tint: lamp.carve, self: lamp.carveSelf * .8 })); });
  return { group, tall: h + 1, wide: sides.length ? 11.4 : 8 };
}
// The other books that say the same thing, standing open to the valley under one ring of columns.
export function books(air, lamp, { items }, { cover }) {
  const group = new THREE.Group(), n = items.length, R = 5.2, parts = steps(lamp, 6.6, 3, .32), page = lit(air, { tint: "#ecdcb2" }), foot = .96;
  for (let i = 0; i < 6; i++) { const a = Math.PI + .28 + i / 5 * (Math.PI - .56); parts.push(column(6.2, .34, Math.cos(a) * R, foot, Math.sin(a) * R * .72 - .2, lamp.stone)); }
  const beam = new THREE.Shape(); beam.absarc(0, 0, R + .55, -.2, Math.PI + .2, false); beam.absarc(0, 0, R - .55, Math.PI + .2, -.2, true); parts.push(tint(new THREE.ExtrudeGeometry(beam, { depth: .55, bevelEnabled: false, curveSegments: 40 }).rotateX(-Math.PI / 2).scale(1, 1, .72).translate(0, foot + 6.2, -.2), lamp.stone)); group.add(joined(air, parts));
  const w = n > 2 ? 2.35 : 2.9; items.forEach((b, i) => { const x = (((n - 1) / 2) - i) * (w + .55), h = w * 1.35, thick = .28 + b.leaves * .0024, face = lit(air, { map: sheet(coverOf(cover, b.title, b.coat)), shine: 1.5, self: lamp.dim }), m = new THREE.Mesh(new THREE.BoxGeometry(w, h, thick), [page, page, page, page, face, page]); m.position.set(x, foot + h / 2, .9 - Math.abs(x) * .22); m.rotation.y = -x * .07; m.userData.item = b.id; group.add(m); });
  return { group, tall: 8, wide: 11.6 };
}
// A slab of sapphire: the Torah written in rows as long as the skip, so that the hidden word stands in one column.
export function cipher(air, lamp, { rows, column: col }) {
  const group = new THREE.Group(), R = rows.length, C = rows[0].length, cell = .74, W = C * cell + .5, H = R * cell + .5, k = 72;
  const field = canvasOf(C * k + 48, R * k + 48, (g, w, h) => { const deep = g.createLinearGradient(0, 0, w, h); lamp.slab.forEach((c, i) => deep.addColorStop(i / (lamp.slab.length - 1), c)); g.fillStyle = deep; g.fillRect(0, 0, w, h); g.textAlign = "center"; g.textBaseline = "middle"; g.font = `500 ${k * .66}px ${letterFace}`; g.fillStyle = lamp.slabInk; rows.forEach((row, r) => [...row].forEach((c, i) => { if (i !== col) g.fillText(c, w - 24 - (i + .5) * k, 24 + (r + .54) * k); })); });
  const edge = lit(air, { tint: lamp.sapphire, shine: 1.2 }), plate = new THREE.Mesh(new THREE.BoxGeometry(W, H, .42), [edge, edge, edge, edge, lit(air, { map: sheet(field), shine: 1.8, self: lamp.dim * 1.6 }), edge]); plate.position.y = H / 2 + .9;
  const rim = [box(W + .3, .16, .56, 0, .82, 0, lamp.gold), box(W + .3, .16, .56, 0, H + .98, 0, lamp.gold), box(.16, H + .3, .56, -(W / 2 + .08), H / 2 + .9, 0, lamp.gold), box(.16, H + .3, .56, W / 2 + .08, H / 2 + .9, 0, lamp.gold)]; group.add(joined(air, [...steps(lamp, W * .82, 2, .38), ...rim], { shine: .8 }), plate);
  const x = W / 2 - .25 - (col + .5) * cell, beam = plane(air, canvasOf(8, 64, (g, w, h) => { g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); }), cell * .96, R * cell, x, H / 2 + .9, .22, { tint: lamp.gold, self: .35, alpha: 0 }); group.add(beam);
  const lights = rows.map((row, r) => { const s = word(row[col], { size: 160, color: "#ffffff", weight: 800, pad: .1 }), m = plane(air, s.canvas, cell * 1.02 * s.ratio, cell * 1.02, x, H + .65 - (r + .5) * cell, .24, { tint: lamp.found, self: .7 }); group.add(m); return m; });
  return { group, tall: H + 1.1, wide: W + 1.6, reveal: t => { lights.forEach((m, r) => { const q = Math.max(0, Math.min(1, t * (R + 2) - r)); m.material.uniforms.uAlpha.value = q; m.scale.setScalar(1 + (1 - q) * 1.3); }); beam.material.uniforms.uAlpha.value = lamp.beam * Math.max(0, Math.min(1, t * 2 - .6)); } };
}
// A circle of seats with one standing lamp for every researcher whose name is signed on what was found.
export function people(air, lamp, { items }) {
  const group = new THREE.Group(), n = items.length, parts = [tint(new THREE.CylinderGeometry(6, 6.1, .24, 56).translate(0, .12, 0).toNonIndexed(), lamp.stone)], fires = [], gap = 4.6;
  for (let i = 0; i < 9; i++) { const a = Math.PI * (1.06 + i / 8 * .88); parts.push(box(1.5, .62, .8, 0, 0, 0, lamp.stone, .95).rotateY(-a - Math.PI / 2).translate(Math.cos(a) * 5, .54, Math.sin(a) * 5)); }
  items.forEach((p, i) => { const x = ((n - 1) / 2 - i) * gap; parts.push(column(4.2, .3, x, .24, .3, lamp.stone), tint(new THREE.LatheGeometry([[.12, 0], [.62, .2], [.78, .52], [.7, .54], [.5, .26], [0, .16]].map(q => new THREE.Vector2(...q)), 24).translate(x, 4.44, .3).toNonIndexed(), lamp.gold)); const fire = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve([[0, 0], [.2, .05], [.32, .32], [.24, .72], [.09, 1.12], [0, 1.5]].map(q => new THREE.Vector2(...q))).getPoints(24), 20), lit(air, { tint: lamp.flameTint, self: .3 })); fire.position.set(x, 4.62, .3); group.add(fire); fires.push(fire);
    const c = canvasOf(560, 170, (g, W, H) => { g.fillStyle = lamp.plate; g.fillRect(0, 0, W, H); g.strokeStyle = lamp.gold; g.lineWidth = 7; g.strokeRect(8, 8, W - 16, H - 16); g.textAlign = "center"; g.textBaseline = "middle"; g.direction = "rtl"; g.fillStyle = lamp.plateInk; fit(g, p.title, W - 60, 92); g.fillText(p.title, W / 2, H * .54); }); const m = plane(air, c, 3.7, 1.12, x, 2.1, .86, { self: lamp.dim * 2 }); m.userData.item = p.id; group.add(m); });
  group.add(joined(air, parts)); return { group, tall: 6.6, wide: Math.max(9, n * gap + 2.4), move: t => fires.forEach((f, i) => f.scale.set(1 + Math.sin(t * 7 + i) * .05, 1 + Math.sin(t * 9.3 + i * 2) * .09, 1)) };
}
// The years as standing stones: the height of each is the number of documents. A gold crown marks a year with a post.
export function time(air, lamp, { years, marks }) {
  const group = new THREE.Group(), list = [...Object.keys(years).map(Number), ...marks], from = Math.min(...list), to = Math.max(...list, from + 4), n = to - from + 1, most = Math.max(1, ...Object.values(years)), R = 6.8, parts = [tint(new THREE.CylinderGeometry(R + 1.3, R + 1.4, .22, 60).translate(0, .11, 0).toNonIndexed(), lamp.stone)];
  for (let i = 0; i < n; i++) { const y = from + i, noted = marks.includes(y), a = Math.PI * (1.03 + .94 * (1 - i / Math.max(1, n - 1))), k = years[y] || 0, h = k ? .9 + Math.sqrt(k / most) * 4.4 : noted ? .8 : .3, x = Math.cos(a) * R, z = Math.sin(a) * R * .62, w = Math.min(1.35, 15.5 / n); parts.push(box(w, h, w * .8, x, .22 + h / 2, z, k ? lamp.tones[i % 5] : lamp.stone, k ? 1 : .85)); if (noted) parts.push(tint(new THREE.TorusGeometry(w * .42, .09, 8, 24).rotateX(Math.PI / 2).translate(x, h + .5, z).toNonIndexed(), lamp.gold)); const s = word(String(y), { size: 84, color: "#ffffff", weight: 700, pad: .06 }), m = plane(air, s.canvas, w * 1.02, w * 1.02 / s.ratio, x, .52, z + w * .42, { tint: k ? lamp.onTone : lamp.carve, self: .3 }); if (k || noted) group.add(m); }
  const dial = tint(new THREE.ConeGeometry(.3, 2.6, 4).translate(0, 1.5, 1.6).toNonIndexed(), lamp.gold); parts.push(dial); group.add(joined(air, parts)); return { group, tall: 6, wide: 15.5 };
}
// The verse itself, on an open scroll.
export function verse(air, lamp, { text, name }) {
  const group = new THREE.Group(), w = 6.2, h = 4.7, foot = 1.15, parts = steps(lamp, 5, 2, .36);
  parts.push(box(6.8, .5, 2, 0, .95, 0, lamp.stone)); for (const s of [-1, 1]) { const x = s * (w / 2 + .3); parts.push(drum(.42, .42, h + .1, x, foot + h / 2 + .2, 0, "#f0e0b8"), drum(.62, .62, .16, x, foot + .14, 0, lamp.gold), drum(.62, .62, .16, x, foot + h + .28, 0, lamp.gold), tint(new THREE.LatheGeometry([[0, 0], [.16, .02], [.12, .3], [.3, .5], [.32, .72], [.1, .98], [0, 1.12]].map(q => new THREE.Vector2(...q)), 18).translate(x, foot + h + .34, 0).toNonIndexed(), lamp.gold)); }
  group.add(joined(air, parts, { shine: .6 })); const c = canvasOf(1024, 776, (g, W, H) => { g.fillStyle = "#f7e9c6"; g.fillRect(0, 0, W, H); const shade = g.createLinearGradient(0, 0, W, 0); shade.addColorStop(0, "#8a5f2c88"); shade.addColorStop(.12, "#8a5f2c00"); shade.addColorStop(.88, "#8a5f2c00"); shade.addColorStop(1, "#8a5f2c88"); g.fillStyle = shade; g.fillRect(0, 0, W, H); g.textAlign = "center"; g.textBaseline = "middle"; g.direction = "rtl"; g.fillStyle = "#2c190b"; let size = 104, lines; do { size -= 6; g.font = `600 ${size}px ${letterFace}`; lines = wrap(g, text, W - 150); } while (lines.length * size * 1.36 > H - 190 && size > 30); lines.forEach((l, i) => g.fillText(l, W / 2, (H - 70) / 2 + (i - (lines.length - 1) / 2) * size * 1.36)); g.font = `600 46px ${letterFace}`; g.fillStyle = "#8a4b00"; g.fillText(name, W / 2, H - 52); });
  const leaf = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 1, 1), lit(air, { map: sheet(c), tint: "#fffaf0", self: lamp.dim * 1.4 })); leaf.position.set(0, foot + h / 2 + .2, .36); group.add(leaf); return { group, tall: 7, wide: 9.4 };
}
export const MAKE = { tree, number, books, cipher, people, time, verse };

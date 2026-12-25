// One camera, one light, one way: from the Hall, through the stone gate and the wall of the Song, to the book, into its page and out into its research.
// Already on every page. Named here so that this scene shares the bundler's helpers with React; without it the build adds one more file to every page.
import "react";
import "react/jsx-runtime";
import * as THREE from "three";
// The one page that opens the walk gets its room with it: a second dynamic import of a shared module would add a file to every page of the site.
export { loadTorahRoom } from "../torahRoom2029.js";
import data from "./walk.data.json";
import { hallOf, printed } from "./hallArt.js";
import tallGate from "./art/gate-tall.webp";
import wideGate from "./art/gate-wide.webp";
import coverArt from "./art/cover.webp";
import paperArt from "./art/paper.webp";
import inkArt from "./art/page-40-ink.webp";
import linesArt from "./art/lines-40.webp";
import grainArt from "./art/wall.webp";
import { LAMPS, airOf, canvasOf, clamp, coverOf, ease, letterFace, lit, masonry, mix, pictureOf, raw, release, sheet, word } from "./matter.js";
import { characterOf } from "../../../../data/royalLibrary2029.js";
import { book, sapphire, shin, silence, tower, voices } from "./models.js";
export const EXHIBITS = [["tower", tower], ["shin", shin], ["voices", voices], ["silence", silence], ["sapphire", sapphire], ["book", book]];
export const LAST = 6 + EXHIBITS.length;
// Where the picture of the gate is open, in its own pixels.
const GATES = { tall: { src: tallGate, w: 768, h: 1376, cx: 385, spring: 455, r: 180, base: 1130, doors: [314, 454], top: 315, metre: 3 / 360 }, wide: { src: wideGate, w: 1376, h: 768, cx: 686, spring: 315, r: 149, base: 660, doors: [627, 744], top: 210, metre: 3 / 298 } };
const LINE = { x: 33, y: 969, w: 468, h: 96 }, LOST = { x: 410.7, y: 1016.4 }; // page 40: the three enlarged lines, and the gap where the ר is missing
/** `bodies` ([id, make][]) opens another room behind the same gate: the hall, the gate, and then the bodies at once, without the way of the book. */
export function createWalk(host, { light, calm, start = 0, room, onRest, onMove, bodies }) {
  const own = !!bodies, AT = own ? 2 : 6; let list = bodies || EXHIBITS; const END = AT + list.length;
  const lamp = LAMPS[light], air = airOf(light), open6 = { ...air, uHole: { value: new THREE.Vector3() } }, dawn = { value: new THREE.Vector3() }, wide = host.clientWidth / host.clientHeight > (own ? 1.2 : .9), G = wide ? GATES.wide : GATES.tall, still = { gone: false };
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "low-power" }); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75)); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor(new THREE.Color().setRGB(...air.uFog.value.toArray(), THREE.LinearSRGBColorSpace)); host.append(renderer.domElement);
  const scene = new THREE.Scene(), fov = wide ? 45 : 60, camera = new THREE.PerspectiveCamera(fov, 1, .02, 140);
  const FLOOR = wide ? -3 : -2.4, DEEP = wide ? 40 : 46, half = G.w * G.metre / 2, high = G.h * G.metre, baseY = FLOOR + (G.h - G.base) * G.metre, eye = baseY + (wide ? 1.75 : 1.9);
  const hall = new THREE.Group(), gate = new THREE.Group(), way = new THREE.Group(), study = new THREE.Group(), research = new THREE.Group(); scene.add(hall, gate, way, study, research); gate.position.set(0, FLOOR, -DEEP); way.position.set(0, baseY, -DEEP); study.position.copy(way.position);
  const WALL = -7, X = wide ? 4 : 1.62, ROW = wide ? .36 : .3, SHELF = wide ? -14.6 : -13.4, BOOK = { z: SHELF + 1.5, y: wide ? 1.5 : 1.42, w: 1, h: 1.35 }, FIELD = BOOK.z - 1.2, ROOM = own ? -9 : FIELD;
  const open = { value: 0 }, doors = []; let cover, letter, exhibits = [], signs = [], ready = false;
  const add = (to, geometry, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); to.add(m); return m; };

  function buildHall(image) {
    // The picture of the Hall is thrown from the visitor's first place onto a real floor, walls and vault, so walking changes it as walking does.
    const v = hallOf(light, wide), vp = parseFloat(v.end.split(" ")[1]) / 100, tan = Math.tan(fov / 2 * Math.PI / 180), ratio = image.width / image.height;
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: sheet(image) }, uFit: { value: new THREE.Vector3(tan * 1.06, ratio, 1 - vp) }, uAspect: { value: 1 }, uLevel: { value: lamp.hall }, uTone: { value: light === "parchment" ? new THREE.Vector3(1.08, .83, .5) : light === "light" ? new THREE.Vector3(.84, .95, 1.12) : new THREE.Vector3(1, 1, 1) }, uFlame: air.uFlame, uFire: air.uFire, uFog: air.uFog, uGone: { value: 0 } },
      vertexShader: "varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
      fragmentShader: "varying vec3 vW;uniform sampler2D map;uniform vec3 uFit,uTone,uFlame,uFire,uFog;uniform float uAspect,uLevel,uGone;void main(){float z=max(.4,-vW.z);vec2 s=vW.xy/z/uFit.x*.5;vec2 uv=uAspect>uFit.y?vec2(.5+s.x/uAspect,uFit.z+s.y*uFit.y/uAspect):vec2(.5+s.x/uFit.y,uFit.z+s.y);uv=clamp(uv,.003,.997);vec3 c=texture2D(map,uv).rgb*uTone*uLevel;float d=length(uFlame-vW);c+=c*uFire*.22/(1.+d*d*.12);gl_FragColor=vec4(mix(c,uFog,uGone),1.);}" });
    const long = DEEP + 3, mid = -DEEP / 2 + 1.5, top = high + FLOOR; hall.userData.m = m;
    const f = add(hall, new THREE.PlaneGeometry(half * 2, long), m, 0, FLOOR, mid); f.rotation.x = -Math.PI / 2; const c = add(hall, new THREE.PlaneGeometry(half * 2, long), m, 0, top, mid); c.rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) { const w = add(hall, new THREE.PlaneGeometry(long, high), m, s * half, FLOOR + high / 2, mid); w.rotation.y = -s * Math.PI / 2; }
  }
  const px = (x, y) => new THREE.Vector2((x - G.w / 2) * G.metre, (G.h - y) * G.metre), arch = y => (y < G.spring ? Math.sqrt(Math.max(0, G.r ** 2 - (G.spring - y) ** 2)) : G.r);
  const pictured = geometry => { const p = geometry.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) uv.set([p.getX(i) / (G.w * G.metre) + .5, p.getY(i) / high], i * 2); geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); return geometry; };
  function buildGate(image, stone) {
    const map = sheet(canvasOf(image.width, image.height, (g, w, h) => { g.drawImage(image, 0, 0); g.globalCompositeOperation = "destination-in"; const e = w * .16, across = g.createLinearGradient(0, 0, w, 0), down = g.createLinearGradient(0, 0, 0, h * .16); for (const [o, c] of [[0, "#0000"], [e / w, "#000"], [1 - e / w, "#000"], [1, "#0000"]]) across.addColorStop(o, c); down.addColorStop(0, "#0000"); down.addColorStop(1, "#000"); g.fillStyle = across; g.fillRect(0, 0, w, h); g.fillStyle = down; g.fillRect(0, 0, w, h); })), rim = []; rim.push([G.cx - G.r, G.base]); for (let i = 0; i <= 40; i++) { const a = Math.PI - i / 40 * Math.PI; rim.push([G.cx + Math.cos(a) * G.r, G.spring - Math.sin(a) * G.r]); } rim.push([G.cx + G.r, G.base]);
    const wall = new THREE.Shape([px(0, G.h), px(G.w, G.h), px(G.w, 0), px(0, 0)]); wall.holes.push(new THREE.Path(rim.map(p => px(...p)))); add(hall, new THREE.ShapeGeometry(wall), hall.userData.m, 0, FLOOR, -DEEP - .06); add(gate, pictured(new THREE.ShapeGeometry(wall)), lit(air, { map, shine: .25, clear: true, own: { uSelf: dawn } })); const glow = add(gate, new THREE.PlaneGeometry(1.7, 7), lit(air, { map: sheet(canvasOf(64, 128, (g, w, h) => { const k = g.createRadialGradient(w / 2, h * .62, 4, w / 2, h * .62, h * .62); k.addColorStop(0, "#ffffff"); k.addColorStop(.5, "#ffffff99"); k.addColorStop(1, "#ffffff00"); g.fillStyle = k; g.fillRect(0, 0, w, h); })), tint: lamp.glow, self: .9, clear: true }), 0, (G.h - G.base) * G.metre + 2.9, -1.4); gate.userData.glow = glow;
    const at = [], uv = [], index = []; rim.forEach((p, i) => { const q = px(...p); at.push(q.x, q.y, 0, q.x, q.y, -.9); uv.push(i * .12, 0, i * .12, .25); if (i) { const k = i * 2; index.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); const depth = new THREE.BufferGeometry(); depth.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); depth.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); depth.setIndex(index); depth.computeVertexNormals(); add(gate, depth, lit(air, { map: stone, tint: "#c9ad82", side: THREE.DoubleSide }));
    [-1, 1].forEach((s, k) => { const inner = G.doors[k], jamb = G.cx + s * G.r, points = [px(inner, G.base), px(jamb, G.base), px(jamb, G.spring)]; for (let i = 1; i <= 14; i++) { const x = mix(jamb, inner, i / 14), y = G.spring - Math.sqrt(Math.max(0, G.r ** 2 - (x - G.cx) ** 2)); points.push(px(x, Math.max(y, G.top))); }
      const pivot = new THREE.Group(), leaf = pictured(new THREE.ShapeGeometry(new THREE.Shape(points))), hinge = px(jamb, 0).x; leaf.translate(-hinge, 0, 0); pivot.position.set(hinge, 0, -.12); add(pivot, leaf, lit(air, { map, side: THREE.DoubleSide, shine: .4, own: { uSelf: dawn } })); gate.add(pivot); doors.push([pivot, s]); });
    void arch;
  }
  // The Song at the Sea as masonry, thirty lines long. Each half of the wall turns on its outer edge and becomes a side of the way: ״והמים להם חומה מימינם ומשמאלם״.
  function buildSong(stone, grain) {
    const rows = 22, tall = rows * ROW, W = X * 2, cw = wide ? 2048 : 1024, ch = Math.round(cw * tall / W), geos = { at: [], uv: [], n: [], hinge: [], index: [] }, bricks = [];
    for (let r = 0; r < rows; r++) { const line = data.song[r % 30], widths = line.length === 1 ? [1] : line.length === 2 ? [.49, .49] : [.225, .52, .225], gap = line.length < 2 ? 0 : (1 - widths.reduce((a, b) => a + b)) / (line.length - 1); let x = X; line.forEach((text, i) => { const w = widths[i] * W; bricks.push({ text: printed(text), x: x - w / 2, w, r }); x -= w + gap * W; }); }
    const face = canvasOf(cw, ch, g => { const tone = { dark: ["#4753b8", "#ffe3a6"], parchment: ["#fff3d2", "#38210f"], light: ["#fdfaf2", "#1b2f7c"] }[light]; g.fillStyle = "#fff"; g.fillRect(0, 0, cw, ch); g.globalAlpha = light === "dark" ? .75 : .32; const p = g.createPattern(grain, "repeat"); g.fillStyle = p; g.fillRect(0, 0, cw, ch); g.globalAlpha = 1; g.globalCompositeOperation = "multiply"; g.fillStyle = tone[0]; g.fillRect(0, 0, cw, ch); g.globalCompositeOperation = "source-over"; g.textAlign = "center"; g.textBaseline = "middle"; g.direction = "rtl"; const k = cw / W, rh = ROW * k;
      for (const b of bricks) { const x = (b.x + X) * k, y = ch - (rows - b.r - .5) * rh, w = b.w * k; g.fillStyle = light === "dark" ? "#ffffff2e" : "#ffffffa0"; g.fillRect(x - w / 2, y - rh / 2, w, 3); g.fillStyle = "#0006"; g.fillRect(x - w / 2, y + rh / 2 - 4, w, 4); let size = rh * .56; g.font = `600 ${size}px ${letterFace}`; const m = g.measureText(b.text).width; if (m > w * .92) { size *= w * .92 / m; g.font = `600 ${size}px ${letterFace}`; } g.fillStyle = tone[1]; g.fillText(b.text, x, y + rh * .03); } });
    for (const b of bricks) { const side = Math.abs(b.x) < b.w * .3 ? (b.r % 2 ? 1 : -1) : Math.sign(b.x), y = (rows - b.r - .5) * ROW, box = new THREE.BoxGeometry(b.w - .008, ROW - .008, .3), p = box.attributes.position, n = box.attributes.normal, start = geos.at.length / 3; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + b.x, yy = p.getY(i) + y; geos.at.push(x, yy, p.getZ(i)); geos.n.push(n.getX(i), n.getY(i), n.getZ(i)); const front = n.getZ(i) > .5; geos.uv.push(front ? (x + X) / W : (b.x - b.w * .46 + X) / W + p.getZ(i) * .02, front ? yy / tall : (y + ROW * .42) / tall); geos.hinge.push(side * X, clamp(1 - y / (12 * ROW))); } for (const i of box.index.array) geos.index.push(start + i); }
    const g = new THREE.BufferGeometry(); for (const [name, list, size] of [["position", geos.at, 3], ["normal", geos.n, 3], ["uv", geos.uv, 2], ["aHinge", geos.hinge, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size)); g.setIndex(geos.index); const m = add(way, g, lit(air, { map: sheet(face), swing: open, side: THREE.DoubleSide, shine: .35 }), 0, 0, WALL); m.frustumCulled = false;
    const plain = lit(air, { map: stone, tint: lamp.stone }), scale = (geometry, x, y) => { const uv = geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * x, uv.getY(i) * y); return geometry; };
    for (const s of [-1, 1]) { add(way, scale(new THREE.PlaneGeometry(10, 12), 3, 3.6), plain, s * (X + 5.02), 6, WALL); const side = add(way, scale(new THREE.PlaneGeometry(7, 12), 2, 3.6), plain, s * (X + .9), 6, WALL / 2 - .4); side.rotation.y = -s * Math.PI / 2; const inner = add(way, scale(new THREE.PlaneGeometry(9, 12), 2.6, 3.6), plain, s * (X + (wide ? 1.6 : .75)), 6, WALL - 5.2); inner.rotation.y = -s * Math.PI / 2; }
    add(way, scale(new THREE.PlaneGeometry(X * 2, 6), 1, 2), plain, 0, tall + 3, WALL); const ground = add(way, scale(new THREE.PlaneGeometry(14, 24), 4, 7), lit(air, { map: stone, tint: light === "dark" ? "#6f6a92" : lamp.stone, shine: .4 }), 0, 0, -12); ground.rotation.x = -Math.PI / 2; ground.material.uniforms.uTint.value.multiplyScalar(.92);
  }
  function buildBooks(coverImage, stone) {
    // The books on three steps, every one of them seen. The thickness of each is its number of pages. Ahavat Torah stands first.
    const back = add(way, new THREE.CircleGeometry(3.4, 48), lit(air, { map: sheet(canvasOf(256, 256, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, "#ffffff"); r.addColorStop(.5, "#ffffff88"); r.addColorStop(1, "#ffffff00"); g.fillStyle = r; g.fillRect(0, 0, w, w); })), tint: lamp.glow, self: light === "dark" ? .5 : .3, clear: true }), 0, 2, SHELF - 1.2); back.renderOrder = -1;
    add(way, new THREE.PlaneGeometry(16, 12), lit(air, { map: stone, tint: lamp.stone }), 0, 6, SHELF - 1.3);
    const step = lit(air, { map: stone, tint: lamp.stone, shine: .3 }), span = wide ? 5.6 : 3.4; add(way, new THREE.BoxGeometry(span, 2.2, .7), step, 0, 1.1, SHELF - .5); add(way, new THREE.BoxGeometry(span, .86, .7), step, 0, .43, SHELF + .2);
    const covers = data.books.map((b, i) => sheet(coverOf(coverImage, b.title, b.slug === "ahavat-torah" ? null : characterOf(b).coat)));
    const page = lit(air, { tint: "#e8d6a8" }), others = data.books.map((b, i) => ({ ...b, i })).filter(b => b.slug !== "ahavat-torah"), low = [1, -1, 2, -2].slice(0, wide ? 2 + 2 * (others.length > 9) : 2), high = others.length - low.length, gap = Math.min(wide ? 1.12 : .82, (span - .2) / high), places = [...Array.from({ length: high }, (_, k) => [((high - 1) / 2 - k) * gap, 2.2, SHELF - .5]), ...low.map(k => [k * (wide ? 1.5 : 1.06), .86, SHELF + .2])], small = Math.min(1, gap / .8);
    others.forEach((b, k) => { const [x, y, z] = places[k], thick = .05 + b.pages * .0012, shell = lit(air, { map: covers[b.i], shine: 1.5 }), size = k < high ? small : 1, m = add(way, new THREE.BoxGeometry(.74 * size, size, thick), [page, page, page, page, shell, page], x, y + size / 2, z); m.userData.slug = b.slug; m.userData.name = b.title; m.rotation.y = -x * .07; signs.push(m); });
    cover = covers[data.books.findIndex(b => b.slug === "ahavat-torah")];
  }
  function buildBook(images) {
    const { paper, ink, lines } = images, { w, h } = BOOK, thick = .05 + 99 * .0012, plinth = lit(air, { map: images.stone, tint: lamp.stone, shine: .3 }); study.position.set(0, baseY, -DEEP);
    const stand = add(way, new THREE.BoxGeometry(wide ? 1.7 : 1.3, BOOK.y - h / 2 - .02, .5), plinth, 0, (BOOK.y - h / 2) / 2 - .02, BOOK.z); stand.userData.stand = true;
    const hide = { tint: "#1c2f7c", shine: .8 }, block = add(study, new THREE.BoxGeometry(w - .03, h - .04, thick), lit(air, { tint: "#e8d6a8" }), 0, BOOK.y, BOOK.z - thick / 2 - .004); void block; add(study, new THREE.BoxGeometry(w, h, .02), lit(air, hide), 0, BOOK.y, BOOK.z - thick - .015);
    const leaf = canvasOf(1020, 1310, (g, W, H) => { g.drawImage(paper, 0, 0, W, H); g.globalCompositeOperation = "multiply"; g.drawImage(ink, 0, 0, W, H); }), pw = w - .03, ph = h - .04; add(study, new THREE.PlaneGeometry(pw, ph), lit(air, { map: sheet(leaf), tint: "#fffaf0", self: light === "dark" ? .12 : 0 }), 0, BOOK.y, BOOK.z);
    const at = (x, y) => [(x / 1020 - .5) * pw, BOOK.y + (.5 - y / 1310) * ph], [lx, ly] = at(LINE.x + LINE.w / 2, LINE.y + LINE.h / 2), close = canvasOf(1304, 268, (g, W, H) => { void paper; g.drawImage(lines, 0, 0, W, H); });
    const near = add(study, new THREE.PlaneGeometry(LINE.w / 1020 * pw, LINE.h / 1310 * ph), lit(air, { map: sheet(close), tint: "#fffaf0", self: light === "dark" ? .12 : 0, clear: true, alpha: 0 }), lx, ly, BOOK.z + .0006); study.userData.near = near;
    const pivot = new THREE.Group(); pivot.position.set(w / 2, BOOK.y, BOOK.z + .008); const lid = add(pivot, new THREE.BoxGeometry(w + .02, h + .03, .018), [0, 1, 2, 3, 4, 5].map(i => lit(air, i === 4 ? { map: cover, shine: 2 } : i === 5 ? { map: sheet(canvasOf(256, 340, (g, W, H) => { g.fillStyle = "#1c2f7c"; g.fillRect(0, 0, W, H); g.drawImage(paper, 12, 12, W - 24, H - 24); g.strokeStyle = "#c99a45"; g.lineWidth = 3; g.strokeRect(12, 12, W - 24, H - 24); })) } : hide)), -w / 2, 0, .01); void lid; study.add(pivot); study.userData.lid = pivot;
    const [gx, gy] = at(LOST.x, LOST.y), sign = word("ר", { size: 256, color: "#ffffff", weight: 800, pad: .1 }), size = 25 / 1310 * ph; letter = add(study, new THREE.PlaneGeometry(size * 1.18 * sign.ratio, size * 1.18), lit(air, { map: sheet(sign.canvas), tint: light === "dark" ? "#b05a00" : "#b4500a", self: .55, clear: true, side: THREE.DoubleSide }), gx, gy, BOOK.z + .002); letter.userData = { x: gx, y: gy };
    study.userData.gap = new THREE.Vector3(gx, gy, BOOK.z);
  }
  function buildResearch() {
    research.position.set(0, baseY, -DEEP + ROOM); const floor = add(research, new THREE.CircleGeometry(30, 64), lit(open6, { tint: light === "dark" ? "#2a2f6e" : light === "light" ? "#ffffff" : "#ead3a0", shine: .6 }), 0, 0, -12); floor.rotation.x = -Math.PI / 2;
    const spots = list.map((_, i) => { if (own && !wide) return (list.length > 3 ? [[1.5, -5.2], [-1.5, -5.2], [1.7, -11], [-1.7, -11], [0, -17]] : [[1.5, -5.2], [-1.5, -5.2], [0, -12]])[i]; if (own && list.length > 3) return [[4.3, -7], [0, -7], [-4.3, -7], [2.4, -13.4], [-2.4, -13.4]][i]; if (wide) return [[4.3, 0, -4.3][i % 3], i < 3 ? -7 : -13.4]; const far = 6.4 + i * 3.1, s = i % 2 ? -1 : 1; return [s * far * (wide ? .27 : .155), -far]; }); research.userData.spots = spots;
    spots.forEach(([x, z]) => { const ring = add(research, new THREE.RingGeometry(1.12, 1.16, 64), lit(open6, { tint: lamp.gold, self: .35 }), x, .01, z); ring.rotation.x = -Math.PI / 2; });
  }
  function fill(torah) {
    exhibits.forEach(e => { e.group.userData.gone = true; research.remove(e.holder); release(e.holder); }); exhibits = list.map(([id, make], i) => { const model = make(open6, lamp, torah, cover), [x, z] = research.userData.spots[i]; model.group.position.set(x, .02, z); const holder = new THREE.Group(); holder.position.copy(model.group.position); model.group.position.set(0, id === "book" ? .55 : 0, 0); model.home = model.group.position.y; model.group.userData.ask = () => { dirty = true; }; holder.add(model.group); research.add(holder); return { id, holder, ...model }; }); dirty = true;
  }

  // Where the eye stands at each stop: [x, y, z, look x, look y, look z, how far ahead the light is held, its reach]
  const abs = (x, y, z) => [x, baseY + y, -DEEP + z], stops = [];
  function plan() {
    const gapY = BOOK.y + (.5 - LOST.y / 1310) * (BOOK.h - .04), gapX = (LOST.x / 1020 - .5) * (BOOK.w - .03), E = eye - baseY, over = own ? [abs(0, wide ? 4 : 3.5, ROOM + (wide ? 3 : -.3)), abs(0, wide ? 1.3 : 1, ROOM - 7), 9, 9] : [abs(0, wide ? 6.2 : 10.5, ROOM + (wide ? 2.6 : 3.4)), abs(0, 0, ROOM - (wide ? 8.6 : 10.2)), 11, 12]; stops.length = 0;
    stops.push([[0, 0, 0], [0, 0, -DEEP], 9, 7], [[0, wide ? .1 : 1.7, -DEEP + (wide ? 7.6 : own ? 6.2 : 8.6)], [0, wide ? .1 : 1.75, -DEEP], 6.6, 6.2]); if (own) stops.push(over); else stops.push([abs(0, E, WALL + (wide ? 6.4 : 5.9)), abs(0, E + .1, WALL), 4.6, 2.4], [abs(0, wide ? 2.1 : 2.05, SHELF + (wide ? 7.2 : 6.5)), abs(0, wide ? 1.72 : 1.5, SHELF), 4.4, 3], [abs(0, BOOK.y + .05, BOOK.z + (wide ? 2.9 : 2.75)), abs(0, BOOK.y - .02, BOOK.z), 1.9, 1.5], [abs(gapX - (wide ? 0 : .012), gapY + .01, BOOK.z + (wide ? .4 : .47)), abs(gapX - (wide ? 0 : .012), gapY, BOOK.z), .36, .3], over);
    (research.userData.spots || []).forEach(([x, z]) => stops.push([abs(x, wide ? 1.75 : 1.9, ROOM + z + (wide ? 5.2 : own ? 3.9 : 4.9)), abs(x, wide ? 1.05 : 1.1, ROOM + z), 3.2, 3.2]));
  }
  const s = { t: start, goal: start, from: start, at: 0, long: 1, hand: null, x: .5, y: .42, tx: .5, ty: .42, spin: 0, apart: 0, apartGoal: 0, clock: 0 }; let sharp = renderer.getPixelRatio(), slow = .016, heavy = 0, dirty = true, frame, last = performance.now(), resting = null;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), eyeAt = new THREE.Vector3(), lookAt = new THREE.Vector3(), ray = new THREE.Vector3();
  function pose(t) {
    const i = Math.min(stops.length - 2, Math.floor(t)), f = t - i, A = stops[i], B = stops[i + 1], k = ease(f); eyeAt.lerpVectors(a.set(...A[0]), b.set(...B[0]), k); lookAt.lerpVectors(a.set(...A[1]), b.set(...B[1]), !own && i === 5 ? ease(f, .35, 1) : own && i === 1 ? ease(f, .45, 1) : k); if (own && i === 1) eyeAt.y = mix(A[0][1], B[0][1], ease(f, .62, 1)); // under the arch first, and only then up
    if (!own && i === 5) { const gap = study.userData.gap, p = ease(f, 0, .55); eyeAt.set(gap.x, baseY + gap.y, mix(A[0][2], -DEEP + BOOK.z - .05, p)); if (f > .55) { const q = ease(f, .5, 1); eyeAt.lerpVectors(a.set(gap.x, baseY + gap.y, -DEEP + BOOK.z - .05), b.set(...B[0]), q); } }
    if (i >= AT) eyeAt.z += Math.sin(Math.PI * f) * 1.6;
    camera.position.copy(eyeAt); camera.lookAt(lookAt); const held = !own && i === 5 ? ease(f, .3, .8) : k; return [mix(A[2], B[2], held), mix(A[3], B[3], held)];
  }
  function draw() {
    const t = clamp(s.t, 0, stops.length - 1), [ahead, reach] = pose(t), r = t - AT + 6;
    hall.visible = t < 1.9; gate.visible = t < 2.4; way.visible = !own && t > .4 && t < 5.02; study.visible = !own && t > 2 && t < 5.62; research.visible = r > 5.02;
    const m = hall.userData.m; if (m) { m.uniforms.uAspect.value = camera.aspect; m.uniforms.uGone.value = ease(t, 1.1, 1.85) * .6; }
    air.uFar.value.set(...(t < 1.4 ? [60, 90] : own ? [10, 27] : r < 5.02 ? [9, 30] : [mix(26, 14, ease(r, 6, 7)), mix(52, 34, ease(r, 6, 7))]));
    doors.forEach(([p, side]) => { p.rotation.y = side * ease(t, 1.02, 1.5) * -1.25; }); open.value = ease(t, 2.05, 2.8);
    if (study.userData.lid) { study.userData.lid.rotation.y = ease(t, 4.02, 4.6) * 2.1; study.userData.near.material.uniforms.uAlpha.value = ease(t, 4.5, 4.8); const fall = ease(t, 4.78, 4.98); letter.visible = t > 4.7; letter.position.set(letter.userData.x, letter.userData.y + (1 - fall) * .16, BOOK.z + .002 + (1 - fall) * .05); letter.rotation.z = (1 - fall) * -.7; letter.material.uniforms.uAlpha.value = ease(t, 4.76, 4.86); const gap = study.userData.gap; air.uHole.value.set(gap.x, baseY + gap.y, t > 5.02 && t < 5.62 ? Math.pow(clamp((t - 5.02) / .5), 3.4) * .95 : 0); }
    ray.set(s.x * 2 - 1, 1 - s.y * 2, .5).unproject(camera).sub(camera.position).normalize(); air.uFlame.value.copy(camera.position).addScaledVector(ray, ahead); if (gate.userData.glow) gate.userData.glow.material.uniforms.uAlpha.value = 1 - ease(t, .75, 1.15) * .86; const flick = calm || light !== "dark" ? 1 : 1 + Math.sin(s.clock * 9.1) * .02 + Math.sin(s.clock * 23.7) * .014; air.uReach.value = reach * flick;
    const room = LAMPS[light].room, amb = LAMPS[light].amb, inner = own ? ease(t, .8, 1.2) * (1 - ease(t, 1.5, 2)) : t < .8 ? 0 : t < 4.3 ? ease(t, .8, 1.2) : 1 - ease(t, 4.3, 4.9); dawn.value.setScalar((light === "dark" ? .75 : .2) * (1 - ease(t, .35, 1))); const far = 1 + (light === "dark" ? 1.1 : .15) * (1 - ease(t, 0, .8)), plain = r > 5.02 ? ease(r, 5.3, 6) : 0; air.uAmb.value.set(...amb.map((n, i) => mix(n * far, room[i], inner) * (1 + plain * (light === "dark" ? .5 : .06)))); air.uFire.value.set(...lamp.flame.map(n => mix(n, light === "dark" ? .58 : light === "parchment" ? .3 : .16, plain)));
    exhibits.forEach((e, i) => { const here = clamp(1 - Math.abs(t - AT - 1 - i)); e.holder.rotation.y = (calm ? 0 : Math.sin(s.clock * .35 + i) * .22) * (e.id === "sapphire" ? .6 : 1) + s.spin * here; e.set(s.apart * here); if (e.home) e.group.position.y = e.home * (1 - s.apart * here * .8); });
    renderer.render(scene, camera); onMove?.(t);
  }
  const lively = () => !calm && (light === "dark" || s.t > AT - .5);
  function tick(now) {
    if (still.gone) return; frame = requestAnimationFrame(tick); if (document.hidden || !ready) { last = now; return; } const real = (now - last) / 1000, dt = Math.min(.1, real); last = now; let moving = dirty; dirty = false;
    if (!s.hand && s.t !== s.goal) { moving = true; if (calm) s.t = s.goal; else { s.at += dt / s.long; const k = clamp(s.at); s.t = mix(s.from, s.goal, k * k * (3 - 2 * k)); if (k >= 1) s.t = s.goal; } }
    if (s.apart !== s.apartGoal) { moving = true; const d = s.apartGoal - s.apart; s.apart = calm || Math.abs(d) < .004 ? s.apartGoal : s.apart + d * Math.min(1, dt * 3.4); }
    const dx = s.tx - s.x, dy = s.ty - s.y; if (Math.abs(dx) + Math.abs(dy) > .001) { moving = true; const k = calm ? 1 : Math.min(1, dt * 9); s.x += dx * k; s.y += dy * k; }
    s.clock += dt; if (moving || lively()) { draw(); slow = slow * .85 + Math.min(.2, real) * .15; if (slow > .042 && ++heavy > 14 && sharp > 1) { sharp = Math.max(1, sharp - .35); heavy = 0; renderer.setPixelRatio(sharp); size(); } } const now2 = !s.hand && s.t === s.goal ? s.goal : null; if (now2 !== resting) { resting = now2; if (Number.isInteger(now2)) onRest?.(now2); }
  }
  const go = (goal, jump) => { goal = clamp(goal, 0, END); s.apartGoal = 0; s.spin = 0; if (jump) s.t = goal; s.from = s.t; s.goal = goal; s.at = 0; const far = Math.abs(goal - s.t); s.long = far <= 1.01 ? (goal > AT && s.t >= AT ? 1.7 : 3) * Math.max(.45, far) : 2.4 + far * .7; dirty = true; };
  function size() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; const lift = host.dataset.side ? 0 : wide ? .1 : own ? .05 : h < 620 ? .19 : .115; camera.setViewOffset(w, h, 0, h * lift, w, h); camera.updateProjectionMatrix(); dirty = true; }
  const watch = new ResizeObserver(size); watch.observe(host);
  // The hand: moving it carries the light; an upward stroke walks on; beside an exhibit a sideways stroke turns it.
  const touch = { down(e) { const r = host.getBoundingClientRect(); s.hand = { x: e.clientX, y: e.clientY, t: s.t, far: 0, mode: null, spin: s.spin, r }; s.tx = (e.clientX - r.left) / r.width; s.ty = (e.clientY - r.top) / r.height; host.setPointerCapture?.(e.pointerId); dirty = true; },
    move(e) { const r = host.getBoundingClientRect(); if (!s.hand && e.pointerType !== "mouse") return; s.tx = (e.clientX - r.left) / r.width; s.ty = (e.clientY - r.top) / r.height; dirty = true; const h = s.hand; if (!h) return; const dx = e.clientX - h.x, dy = e.clientY - h.y; h.far = Math.max(h.far, Math.hypot(dx, dy)); if (!h.mode && h.far > 12) h.mode = Math.abs(dy) > Math.abs(dx) * 1.2 ? "walk" : "turn"; if (h.mode === "walk") { s.t = clamp(h.t - dy / (r.height * .6), 0, END); } else if (h.mode === "turn" && s.goal > AT) s.spin = h.spin + dx * .009; },
    up(e) { const h = s.hand; s.hand = null; if (!h) return; if (h.mode === "walk") { const d = s.t - h.t, goal = Math.abs(d) < .12 ? Math.round(h.t) : d > 0 ? Math.ceil(s.t - .02) : Math.floor(s.t + .02), spin = s.spin; go(goal); s.spin = spin; } else if (h.far < 9) tap(e); dirty = true; } };
  const caster = new THREE.Raycaster(), point = new THREE.Vector2(); let onTap = null;
  function tap(e) { const r = host.getBoundingClientRect(), lift = camera.view ? camera.view.offsetY / camera.view.fullHeight : 0; void lift; point.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); caster.setFromCamera(point, camera); if (!own && s.t > 2.9 && s.t < 3.1) { const hit = caster.intersectObjects([...signs, ...study.children], true)[0]; if (hit) { onTap?.(hit.object.userData.slug || "ahavat-torah", hit.object.userData.name); return; } } if (s.t === AT) { const hit = caster.intersectObjects(exhibits.map(x => x.holder), true)[0]; if (hit) { let o = hit.object; while (o && !exhibits.some(x => x.holder === o)) o = o.parent; go(AT + 1 + exhibits.findIndex(x => x.holder === o)); return; } } if (s.t === s.goal) onTap?.(null); }
  for (const [name, f] of [["pointerdown", touch.down], ["pointermove", touch.move], ["pointerup", touch.up], ["pointercancel", touch.up]]) host.addEventListener(name, f);
  const lost = e => { e.preventDefault(); }, back = () => { dirty = true; }; renderer.domElement.addEventListener("webglcontextlost", lost); renderer.domElement.addEventListener("webglcontextrestored", back);
  const spot = new THREE.Vector3();
  const api = { go, get t() { return s.t; }, setApart: v => { s.apartGoal = v; }, ontap: f => { onTap = f; }, move: (x, y) => { s.tx = clamp(s.tx + x); s.ty = clamp(s.ty + y); dirty = true; },
    // Where an exhibit stands on the screen, for the words under it.
    where: () => (research.userData.spots || []).map(([x, z]) => { spot.set(x, baseY + .02, -DEEP + ROOM + z + 1.2).project(camera); return [(spot.x + 1) / 2, (1 - spot.y) / 2]; }),
    // New bodies on the same places, for a new question.
    show: next => { list = next; if (ready) fill(null); },
    stop() { still.gone = true; cancelAnimationFrame(frame); watch.disconnect(); for (const [name, f] of [["pointerdown", touch.down], ["pointermove", touch.move], ["pointerup", touch.up], ["pointercancel", touch.up]]) host.removeEventListener(name, f); exhibits.forEach(e => { e.group.userData.gone = true; }); release(scene); renderer.dispose(); renderer.domElement.remove(); } };
  api.ready = (async () => {
    if (own) { const [gateIm, grain, hallIm] = await Promise.all([G.src, grainArt, hallOf(light, wide).src].map(pictureOf).concat(document.fonts?.load(`800 40px Rubik`, "אב"))); if (still.gone) return; const stone = sheet(masonry(grain)); stone.wrapS = stone.wrapT = THREE.RepeatWrapping; buildHall(hallIm); buildGate(gateIm, stone); buildResearch(); plan(); size(); ready = true; fill(null); draw(); return; }
    const [gateIm, coverIm, paper, ink, lines, grain, hallIm] = await Promise.all([G.src, coverArt, paperArt, inkArt, linesArt, grainArt, hallOf(light, wide).src].map(pictureOf).concat(document.fonts?.load(`800 40px Rubik`, "אב"), document.fonts?.load(`600 40px Rubik`, "אב"))); if (still.gone) return;
    const stone = sheet(masonry(grain)); stone.wrapS = stone.wrapT = THREE.RepeatWrapping; buildHall(hallIm); buildGate(gateIm, stone); buildSong(stone, grain); buildBooks(coverIm, stone); buildBook({ paper, ink, lines, stone }); buildResearch(); plan(); size(); ready = true; draw(); room.then(r => { if (!still.gone) fill(r); }, () => {});
  })();
  frame = requestAnimationFrame(tick); void raw; return api;
}

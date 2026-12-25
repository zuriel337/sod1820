// Behind a window of the palace: the chapter itself, as a scroll between its two staves. A verse lifts off the parchment as stones of words, and a word
// opens into its letters, each with its value. The word that was searched stays gold at every depth. The text is drawn as it was given, letter for letter.
import * as THREE from "three";
import paperArt from "../../books2029/royal/walk/art/paper.webp";
import { LAMPS, airOf, canvasOf, clamp, letterFace, lit, pictureOf, raw, release, sheet } from "../../books2029/royal/walk/matter.js";

const TONE = {
  dark: { wash: "rgba(255,214,150,.30)", ink: "#2b1603", mark: "#7a3b08", slab: "#26308c", word: "#fff1d0", under: "#ffd98a", shade: .5 },
  parchment: { wash: "rgba(255,244,214,.55)", ink: "#2b1603", mark: "#7a3b08", slab: "#3a55b4", word: "#fffaf0", under: "#ffe3a3", shade: .62 },
  light: { wash: "rgba(255,255,255,.66)", ink: "#14235c", mark: "#8a4b12", slab: "#ffffff", word: "#14235c", under: "#8a4b12", shade: .7 },
};
const GOLD = "#f0b63f", GOLD_INK = "#2b1603", PX = 132, TAN = Math.tan(Math.PI / 12);
const pen = (g, size, weight = 600) => { g.font = `${weight} ${size}px ${letterFace}`; g.direction = "rtl"; g.textAlign = "center"; g.textBaseline = "middle"; };
const plate = (w, h, r) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; };

// The parchment lies flat in the middle and rolls away around the two staves.
const VERTEX = `uniform float uAt,uFlat,uR; varying vec2 vUv; varying float vN;
void main(){ float s=position.x+uAt,e=abs(s)-uFlat,d=sign(s),x=s,z=0.; vN=1.; vUv=uv;
  if(e>0.){ float t=min(e/uR,2.9); x=d*(uFlat+uR*sin(t)); z=-uR+uR*cos(t); vN=cos(t); }
  gl_Position=projectionMatrix*modelViewMatrix*vec4(x,position.y,z,1.); }`;
const FRAGMENT = `uniform sampler2D map; uniform float uDim,uShade; varying vec2 vUv; varying float vN;
void main(){ vec4 t=texture2D(map,vUv); float n=clamp(vN,0.,1.); gl_FragColor=vec4(t.rgb*mix(uShade*.55,1.,pow(n,.7))*uDim,1.); }`;

export function createChamber(host, { light, calm, onPick }) {
  const tone = TONE[light], lamp = LAMPS[light], air = airOf(light), renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor(0, 0); renderer.domElement.setAttribute("aria-hidden", "true"); host.append(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 1, 80), book = new THREE.Group(), stones = new THREE.Group(); scene.add(book, stones);
  air.uFar.value.set(200, 300); air.uReach.value = 14; air.uAmb.value.multiplyScalar(light === "dark" ? 1.7 : 1.15); air.uFlame.value.set(-3, 5, 9);
  const roll = { uAt: { value: 0 }, uFlat: { value: 3 }, uR: { value: .55 }, uDim: { value: 1 }, uShade: { value: tone.shade } };
  const metal = lit(air, { tint: lamp.gold, shine: 1.4, self: .12 }), slab = lit(air, { tint: tone.slab, shine: .5, self: light === "dark" ? .02 : .05 }), leaf = lit(air, { tint: GOLD, shine: 1, self: .1 });
  let view = { W: 8, H: 10, D: 20 }, page = null, given = null, columns = [], tiles = [], paper = null, dirty = true, gone = false, frame, last = performance.now(), hand = null;
  const s = { at: 0, goal: 0, back: 0, dim: 1 }, measure = canvasOf(4, 4, () => {}).getContext("2d");

  /** The words of the chapter, set in columns of the scroll from right to left. */
  function set(verses) {
    const wide = view.W > view.H * 1.05, F = wide ? .42 : .47, CW = wide ? 5.1 : 6, LINE = F * 1.62, CH = LINE * (wide ? 10 : 9) + .9, SIDE = .38, room = CW - SIDE * 2, words = []; pen(measure, F * PX, 600);
    const gap = F * .34; let col = 0, line = 0, x = 0; const lines = Math.floor((CH - .8) / LINE), step = () => { line++; x = 0; if (line >= lines) { line = 0; col++; } };
    const put = (text, more) => { const w = measure.measureText(text).width / PX; if (x + w > room && x > 0) step(); words.push({ ...more, text, col, line, from: x, w }); x += w + gap; };
    verses.forEach((v, i) => { put(v.mark, { v: i, k: -1 }); v.words.forEach((q, k) => put(q.show, { v: i, k, hit: q.hit })); x += gap * 1.4; });
    return { F, CW, CH, LINE, SIDE, lines, words, count: col + 1, wide, show: wide ? Math.min(3, col + 1) : 1 };
  }
  const placeOf = q => ({ x: (page.CW / 2 - page.SIDE - q.from - q.w / 2) - q.col * page.CW, y: page.CH / 2 - .4 - page.LINE * (q.line + .5) });
  function paint(c) {
    const { CW, CH, F, SIDE, LINE } = page, chosen = given.verse;
    return canvasOf(Math.round(CW * PX), Math.round(CH * PX), (g, w, h) => {
      if (paper) g.drawImage(paper, 0, 0, w, h); g.fillStyle = tone.wash; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(122,59,8,.16)"; g.fillRect(0, 0, 2, h);
      for (const q of page.words) if (q.col === c) { const x = (CW - SIDE - q.from - q.w / 2) * PX, y = (.4 + LINE * (q.line + .5)) * PX, off = chosen >= 0 && q.v !== chosen; g.globalAlpha = off ? .34 : 1;
        if (q.hit) { const pw = (q.w + F * .34) * PX, ph = F * 1.34 * PX; g.fillStyle = GOLD; g.beginPath(); g.roundRect(x - pw / 2, y - ph / 2, pw, ph, ph * .2); g.fill(); g.strokeStyle = "#8a4b12"; g.lineWidth = 2; g.stroke(); }
        pen(g, (q.k < 0 ? F * .8 : F) * PX, q.hit ? 800 : q.k < 0 ? 700 : 600); g.fillStyle = q.k < 0 ? tone.mark : q.hit ? GOLD_INK : tone.ink; g.fillText(q.text, x, y + F * .05 * PX); }
      g.globalAlpha = 1; });
  }
  const drop = root => { release(root); root.clear(); };
  function bind() {
    for (const c of columns) if (c) { c.mesh.geometry.dispose(); c.map?.dispose(); c.mesh.material.dispose(); } columns = []; drop(book);
    if (!given?.verses.length) return; page = set(given.verses); const { CW, CH, count, show } = page; roll.uFlat.value = show * CW / 2;
    for (const side of [-1, 1]) { const x = side * roll.uFlat.value, r = roll.uR.value, profile = [[0, 0], [r * .5, 0], [r * .42, .12], [r * .75, .2], [r * .8, .34], [r * .34, .48], [r * .3, .72], [r * .52, .86], [r * .2, 1.06], [0, 1.16]].map(q => new THREE.Vector2(...q)), knob = new THREE.LatheGeometry(profile, 22), stave = new THREE.Mesh(new THREE.CylinderGeometry(r - .05, r - .05, CH, 26), leaf); stave.position.set(x, 0, -r); book.add(stave);
      for (const up of [1, -1]) { const end = new THREE.Mesh(knob, metal), disc = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.42, r * 1.42, .1, 34), metal); end.position.set(x, up * (CH / 2 + .1), -r); if (up < 0) end.rotation.x = Math.PI; disc.position.set(x, up * (CH / 2 + .06), -r); book.add(end, disc); } }
    columns = Array.from({ length: count }, () => null); s.at = s.goal = limit(0); near();
  }
  const limit = at => { if (!page) return 0; const edge = (page.show - 1) / 2 * page.CW; return clamp(at, edge, Math.max(edge, (page.count - 1) * page.CW - edge)); };
  /** Only the columns in sight, and one more on each side, are drawn. */
  function near() {
    if (!page) return; const mid = s.at / page.CW, reach = page.show / 2 + 1.1;
    for (let c = 0; c < page.count; c++) { const inside = Math.abs(c - mid) < reach; if (inside && !columns[c]) { const map = sheet(paint(c)), geometry = new THREE.PlaneGeometry(page.CW, page.CH, 48, 1); geometry.translate(-c * page.CW, 0, 0); const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide, uniforms: { ...roll, map: { value: map } } })); mesh.frustumCulled = false; book.add(mesh); columns[c] = { mesh, map }; dirty = true; }
      else if (!inside && columns[c]) { const { mesh, map } = columns[c]; book.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); map.dispose(); columns[c] = null; } }
  }
  const redraw = () => { columns.forEach((c, i) => { if (!c) return; const map = sheet(paint(i)); c.mesh.material.uniforms.map.value = map; c.map.dispose(); c.map = map; }); dirty = true; };

  /** One stone with what is written on it. */
  function stone(text, under, w, h, size, hit) {
    const box = new THREE.Group(), body = new THREE.Mesh(new THREE.ExtrudeGeometry(plate(w - .1, h - .1, Math.min(.14, h * .16)), { depth: .2, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2, curveSegments: 5 }), hit ? leaf : slab), rim = new THREE.Mesh(new THREE.ExtrudeGeometry(plate(w + .02, h + .02, Math.min(.18, h * .18)), { depth: .1, bevelEnabled: false, curveSegments: 5 }), metal);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: sheet(canvasOf(Math.max(8, Math.round(w * PX)), Math.max(8, Math.round(h * PX)), (g, cw, ch) => { pen(g, size * PX, hit ? 800 : 700); g.fillStyle = hit ? GOLD_INK : tone.word; g.fillText(text, cw / 2, under ? ch * .41 : ch * .53); if (under) { pen(g, size * PX * .46, 600); g.fillStyle = hit ? GOLD_INK : tone.under; g.fillText(under, cw / 2, ch * .81); } })) }));
    body.position.z = .05; face.position.z = .32; box.add(rim, body, face); stones.add(box); return box;
  }
  const FRONT = 2.4;
  /** The stones of the open verse, row under row, and above them, when a word is open, its letters. */
  function lay() {
    drop(stones); tiles = []; if (!page || given.verse < 0) return; const k = (view.D - FRONT) / view.D, W = view.W * k * .94, H = view.H * k * .92, list = given.verses[given.verse].words, home = i => { const q = page.words.find(x => x.v === given.verse && x.k === i), p = placeOf(q); return [clamp(p.x + s.goal, -view.W / 2, view.W / 2), p.y, .1]; };
    const rowsAt = u => { pen(measure, PX * u, 700); const rows = [[]]; let x = 0; for (const [i, q] of list.entries()) { const w = Math.min(W, measure.measureText(q.show).width / PX + u * .7); if (x + w > W && x > 0) { rows.push([]); x = 0; } rows.at(-1).push({ i, w }); x += w + u * .2; } return rows; };
    let u = page.wide ? .86 : .78, rows = rowsAt(u); while (rows.length * u * 1.85 > H && u > .3) { u *= .94; rows = rowsAt(u); }
    const high = u * 1.6, open = given.word, step = u * 1.85, top = (rows.length - 1) / 2 * step;
    rows.forEach((row, r) => { const total = row.reduce((n, q) => n + q.w, 0) + (row.length - 1) * u * .2; let x = total / 2; for (const { i, w } of row) { const q = list[i], group = stone(q.show, "", w, high, u, q.hit), goal = open < 0 ? [x - w / 2, top - r * step, FRONT] : i === open ? [0, H * .3, FRONT] : [x - w / 2, top - r * step, -9]; x -= w + u * .2; const from = home(i); tiles.push({ group, i, goal, size: open >= 0 && i !== open ? 0 : i === open ? Math.min(1.25, W / w) : 1, now: calm ? [...goal] : from, k: calm ? 1 : .3 }); } });
    if (open >= 0 && given.letters?.length) { const n = given.letters.length, side = Math.min(page.wide ? 2.5 : 2, W / n / 1.1), from = home(open); given.letters.forEach(([c, value], j) => { const group = stone(c, String(value), side, side * 1.35, side * .62, list[open].hit), goal = [((n - 1) / 2 - j) * side * 1.1, -H * .12, FRONT + .2]; tiles.push({ group, letter: true, goal, size: 1, now: calm ? [...goal] : [from[0], from[1], FRONT - .4], k: calm ? 1 : .2 }); }); }
    for (const t of tiles) { t.group.position.set(...t.now); t.group.scale.setScalar(Math.max(.001, t.size * t.k)); t.group.visible = t.size > 0 || !calm; }
    dirty = true;
  }
  const toward = (a, b, f, e = .003) => (calm || Math.abs(b - a) < e ? b : a + (b - a) * f);
  const tick = now => { if (gone) return; frame = requestAnimationFrame(tick); const f = 1 - Math.exp(-(Math.min(.05, (now - last) / 1000)) * 7); last = now; if (document.hidden || !page) return;
    const deep = given.verse >= 0 ? 1 : 0, next = [toward(s.at, s.goal, f), toward(s.back, deep, f)]; if (next[0] !== s.at || next[1] !== s.back) { [s.at, s.back] = next; near(); dirty = true; }
    for (const t of tiles) { const p = t.now.map((v, i) => toward(v, t.goal[i], f)), k = toward(t.k, t.size, f); if (k !== t.k || p.some((v, i) => v !== t.now[i])) { t.now = p; t.k = k; t.group.position.set(...p); t.group.scale.setScalar(Math.max(.001, k)); t.group.visible = k > .02; dirty = true; } }
    if (!dirty) return; dirty = false; roll.uAt.value = s.at; roll.uDim.value = 1 - s.back * (light === "dark" ? .62 : .3); book.position.z = -s.back * 3.4; renderer.render(scene, camera); };
  const size = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; const aspect = w / h, wide = aspect > 1.05, high = Math.max(wide ? 10.1 : 10, (wide ? 9 : 8) / aspect), changed = Math.abs(view.W - high * aspect) > .05 || Math.abs(view.H - high) > .05; view = { W: high * aspect, H: high, D: high / 2 / TAN }; renderer.setSize(w, h, false); camera.aspect = aspect; camera.position.set(0, 0, view.D); camera.updateProjectionMatrix(); dirty = true; if (changed && given && ready.done) { const at = s.goal; bind(); s.at = s.goal = limit(at); near(); lay(); } };
  const ready = { done: false }, watch = new ResizeObserver(size), ray = new THREE.Raycaster(), spot = new THREE.Vector2(); watch.observe(host);
  const turn = by => { if (page) s.goal = limit((Math.round(s.goal / page.CW * 2) / 2 + by * page.show) * page.CW); };
  const on = {
    pointerdown: e => { hand = { x: e.clientX, y: e.clientY, at: s.at, far: 0 }; host.setPointerCapture?.(e.pointerId); },
    pointermove: e => { if (!hand || !page) return; const dx = e.clientX - hand.x; hand.far = Math.max(hand.far, Math.hypot(dx, e.clientY - hand.y)); if (hand.far > 6 && given.verse < 0) { s.at = s.goal = limit(hand.at + dx / host.clientWidth * view.W); near(); dirty = true; } },
    pointercancel: () => { hand = null; },
    pointerup: e => { const h = hand; hand = null; if (!h || !page) return; if (h.far > 6) { if (given.verse < 0) s.goal = limit(page.wide ? s.at : (Math.abs(s.at - h.at) > page.CW * .16 ? Math.round(h.at / page.CW) + Math.sign(s.at - h.at) : Math.round(h.at / page.CW)) * page.CW); return; }
      const box = host.getBoundingClientRect(); spot.set((e.clientX - box.left) / box.width * 2 - 1, 1 - (e.clientY - box.top) / box.height * 2); ray.setFromCamera(spot, camera);
      if (given.verse >= 0) { const hit = tiles.filter(t => !t.letter && t.size > 0).map(t => [t, ray.intersectObject(t.group, true)[0]]).filter(q => q[1]).sort((a, b) => a[1].distance - b[1].distance)[0]; onPick(hit ? (hit[0].i === given.word ? { word: -1 } : { word: hit[0].i }) : tiles.some(t => t.letter && ray.intersectObject(t.group, true).length) ? {} : given.word >= 0 ? { word: -1 } : { verse: -1 }); return; }
      const x = spot.x * view.W / 2, y = spot.y * view.H / 2; if (Math.abs(x) > roll.uFlat.value) return turn(x < 0 ? 1 : -1); let best = null, far = 1.1; for (const q of page.words) { const p = placeOf(q), d = Math.hypot(Math.max(0, Math.abs(p.x + s.at - x) - q.w / 2), p.y - y); if (d < far) { far = d; best = q; } } if (best) onPick({ verse: best.v }); },
  };
  for (const [name, f] of Object.entries(on)) host.addEventListener(name, f);
  const opened = Promise.all([pictureOf(paperArt).then(im => { paper = im; }, () => {}), document.fonts?.load(`600 40px ${letterFace}`, "אבגדה").catch(() => {})]).then(() => { if (gone) return; ready.done = true; size(); if (given) { bind(); lay(); settle(true); } }); frame = requestAnimationFrame(tick);
  const settle = jump => { if (!page) return; const q = page.words.find(x => x.v === (given.verse >= 0 ? given.verse : given.near)); if (q) s.goal = limit(q.col * page.CW); if (jump) s.at = s.goal; near(); };
  return {
    ready: opened, turn,
    /** @param {{ verses: { mark: string, words: { show: string, hit: boolean }[] }[], verse: number, word: number, near: number, letters: [string, number][] }} next */
    show(next) { const before = given; given = next; if (!ready.done) return; if (!before || before.verses !== next.verses) { bind(); settle(true); } else { if (before.verse !== next.verse) redraw(); if (before.verse !== next.verse || before.near !== next.near) settle(false); } if (!before || before.verses !== next.verses || before.verse !== next.verse || before.word !== next.word) lay(); dirty = true; },
    stop() { gone = true; cancelAnimationFrame(frame); watch.disconnect(); for (const [name, f] of Object.entries(on)) host.removeEventListener(name, f); columns.forEach(c => c?.map.dispose()); release(scene); renderer.dispose(); renderer.domElement.remove(); },
  };
}

// The balcony at the end of the book, and the valley under it. A golden thread leaves the open page and becomes a road to every place
// that has a real relation to what is written there. Places with no relation are not built.
import * as THREE from "three";
import coverArt from "../../../src/components/books2029/royal/walk/art/cover.webp";
import paperArt from "../../../src/components/books2029/royal/walk/art/paper.webp";
import grainArt from "../../../src/components/books2029/royal/walk/art/wall.webp";
import dayArt from "./art/far-day.webp";
import nightArt from "./art/far-night.webp";
import parchmentArt from "./art/far-parchment.webp";
import { LAMPS, airOf, canvasOf, clamp, ease, lit, masonry, mix, pictureOf, raw, release, sheet } from "../walk/matter.js";
import { MAKE } from "./places.js";
const leaves = import.meta.glob("../../../src/components/books2029/royal/walk/art/leaf-*.webp", { eager: true, query: "?url", import: "default" }), V = (...a) => new THREE.Vector3(...a);
// What the valley adds to the walk's three lights.
const VALLEY = {
  dark: { far: nightArt, fog: "#131f5c", land: "#27348a", land2: "#0f1a52", bark: "#a8793c", leaves: ["#f2c868", "#e3ab4c", "#c98a3a", "#ffd98a", "#b9772f"], leafSelf: .3, dim: .16, sapphire: "#3f63e8", carve: "#ffd873", carveSelf: .75, slab: ["#16247c", "#2b47c4", "#13206e"], slabInk: "#aebcff", found: "#ffe08a", beam: .3, plate: "#111b58", plateInk: "#fff1d0", flameTint: "#ffcf7a", onTone: "#1a1440", road: "#ffcf66", glow: .62, page: "#e2d3b4", amb: [.62, .64, .92], fire: [.62, .44, .24], reach: [58, 185], tone: [1.02, 1.05, 1.5] },
  parchment: { far: parchmentArt, fog: "#dcc391", land: "#ddc48e", land2: "#b99658", bark: "#6d4420", leaves: ["#b57a1c", "#8d6a1e", "#c9922a", "#7a7430", "#9c4e22"], leafSelf: .12, dim: 0, sapphire: "#2c4fa8", carve: "#7a3f00", carveSelf: 0, slab: ["#22408f", "#3c62bd", "#1d3780"], slabInk: "#e3e9ff", found: "#ffdf80", beam: .22, plate: "#fff6df", plateInk: "#38210f", flameTint: "#ffb340", onTone: "#fff8e8", road: "#a8620c", glow: .4, page: "#fff8e6", amb: [.86, .78, .64], fire: [.4, .28, .14], reach: [80, 210], tone: [1, .95, .86] },
  light: { far: dayArt, fog: "#dfe8f4", land: "#d8e2f0", land2: "#a9bcdc", bark: "#84603a", leaves: ["#d9a531", "#eec45a", "#c98a24", "#f4dc94", "#7f9be0"], leafSelf: .1, dim: 0, sapphire: "#2b56d4", carve: "#955600", carveSelf: 0, slab: ["#1f3fa8", "#4a74e4", "#1f3fa8"], slabInk: "#dfe7ff", found: "#ffe28a", beam: .22, plate: "#ffffff", plateInk: "#14235c", flameTint: "#ffb93e", onTone: "#fffdf6", road: "#c98414", glow: .5, page: "#fffdf8", amb: [.94, .95, .99], fire: [.2, .16, .1], reach: [80, 220], tone: [1, 1, 1.02] },
};
const ORDER = ["number", "verse", "books", "cipher", "tree", "people", "time"];
const SPOTS = { tall: { number: [8, -43], verse: [-8.6, -46], cipher: [17, -64], books: [-17.6, -68], tree: [0, -78], people: [23.5, -98], time: [-24, -104] }, wide: { number: [13, -36], verse: [-13.5, -37], cipher: [30, -50], books: [-31, -51], tree: [0, -58], people: [33, -84], time: [-34, -88] } };
const GROUND = -17; // the tree is the largest thing in the valley
const heave = (x, z) => 1.5 * Math.sin(x * .061 + 1.1) * Math.cos(z * .049 + .4) + .7 * Math.sin(x * .13 + z * .09);

export function createWorld(host, { light, calm, onRest, onPick, onMove }) {
  const lamp = { ...LAMPS[light], ...VALLEY[light] }, air = { ...airOf(light), uFog: { value: raw(lamp.fog) } }, tallView = host.clientWidth / host.clientHeight < .9, spots = tallView ? SPOTS.tall : SPOTS.wide, gone = { now: false };
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.domElement.setAttribute("aria-hidden", "true"); host.append(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .05, 420), FOV = tallView ? 70 : 50, NEAR = tallView ? 54 : 40; scene.background = new THREE.Color().setRGB(...raw(lamp.fog).toArray(), THREE.LinearSRGBColorSpace);
  const land = new THREE.Group(), terrace = new THREE.Group(), valley = new THREE.Group(), arcs = new THREE.Group(); scene.add(land, terrace, valley, arcs); const sky = new THREE.Group(); scene.add(sky);
  const uTime = { value: 0 }, add = (to, geometry, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); to.add(m); return m; };
  const flat = (x, z) => { let k = 1; for (const [sx, sz] of Object.values(spots)) k = Math.min(k, ease(Math.hypot(x - sx, z - sz), 7, 14)); return k; }, height = (x, z) => GROUND + heave(x, z) * flat(x, z);
  // Gold that travels: one material for the thread from the page, the roads and the arcs of a journey.
  const golden = (more = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime, uGrow: { value: 0 }, uTint: { value: raw(lamp.road) }, uFog: air.uFog, uFar: air.uFar, uDim: { value: 1 }, uFlat: { value: more.flat ? 1 : 0 } },
    vertexShader: "varying vec2 vUv;varying float vD;void main(){vUv=uv;vec4 e=modelViewMatrix*vec4(position,1.);vD=-e.z;gl_Position=projectionMatrix*e;}",
    fragmentShader: "varying vec2 vUv;varying float vD;uniform float uTime,uGrow,uDim,uFlat;uniform vec3 uTint,uFog;uniform vec2 uFar;void main(){if(vUv.x>uGrow)discard;float f=fract(uTime*.16-vUv.x*2.);float pulse=smoothstep(.86,1.,f);float head=smoothstep(uGrow-.05,uGrow,vUv.x)*step(uGrow,.995);float side=uFlat>.5?smoothstep(0.,.32,vUv.y)*smoothstep(1.,.68,vUv.y)*smoothstep(1.,.9,vUv.x)*smoothstep(0.,.06,vUv.x):1.;vec3 c=uTint*(.94+.45*pulse+.8*head);c=mix(c,uFog,smoothstep(uFar.x,uFar.y,vD)*.5);gl_FragColor=vec4(c,side*uDim);}" });
  const glowMap = sheet(canvasOf(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, "#ffffff"); r.addColorStop(.35, "#ffffff77"); r.addColorStop(1, "#ffffff00"); g.fillStyle = r; g.fillRect(0, 0, w, w); }));

  function buildSky(image) {
    const H = tallView ? 128 : 206, W = H * 1.5, m = new THREE.ShaderMaterial({ depthWrite: false, side: THREE.DoubleSide, uniforms: { map: { value: sheet(image) }, uFog: air.uFog, uTone: { value: V(...lamp.tone) } }, vertexShader: "varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 vUv;uniform sampler2D map;uniform vec3 uFog,uTone;void main(){vec3 c=texture2D(map,vUv).rgb*uTone;c=mix(uFog,c,smoothstep(.3,.47,vUv.y));gl_FragColor=vec4(c,1.);}" });
    const wall = new THREE.CylinderGeometry(180, 180, H, 48, 1, true, Math.PI - W / 360, W / 180), mesh = new THREE.Mesh(wall, m); mesh.position.y = GROUND + (.5 - .335) * H; mesh.renderOrder = -2; m.side = THREE.BackSide; m.uniforms.map.value.wrapS = THREE.ClampToEdgeWrapping; sky.add(mesh); // the wall is seen from inside, so the picture is turned to stay as painted
    const uv = wall.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  }
  function buildLand(stone) {
    const g = new THREE.PlaneGeometry(420, 176, 150, 90).rotateX(-Math.PI / 2).translate(0, 0, -92), p = g.attributes.position, tone = new Float32Array(p.count * 3), a = raw(lamp.land), b = raw(lamp.land2); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = height(x, z); p.setY(i, y); const k = clamp(.5 + heave(x + 9, z - 7) * .3 * flat(x, z)); tone.set([mix(b.x, a.x, k), mix(b.y, a.y, k), mix(b.z, a.z, k)], i * 3); } g.setAttribute("aTint", new THREE.BufferAttribute(tone, 3)); g.computeVertexNormals(); add(land, g, lit(air, { tinted: true }));
    const floor = add(terrace, new THREE.PlaneGeometry(26, 9), lit(air, { map: (stone.repeat.set(1, 1), stone), tint: lamp.stone, shine: .4 }), 0, 0, 1.1); floor.rotation.x = -Math.PI / 2; const uv = floor.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 2);
    // The balustrade opens in the middle, where the book stands and the thread goes out.
    const from = tallView ? 1.75 : 3.3, long = 9, wood = lit(air, { tint: lamp.stone, shine: .5 }), turned = new THREE.LatheGeometry([[.12, 0], [.12, .06], [.06, .1], [.11, .3], [.05, .52], [.1, .6], [.12, .64], [.12, .7]].map(q => new THREE.Vector2(...q)), 14), many = 22, rail = new THREE.InstancedMesh(turned, wood, many * 2), one = new THREE.Object3D(); let n = 0;
    for (const s of [-1, 1]) { add(terrace, new THREE.BoxGeometry(long, .14, .34), wood, s * (from + long / 2), .81, -3.2); add(terrace, new THREE.BoxGeometry(long, .1, .34), wood, s * (from + long / 2), .05, -3.2); add(terrace, new THREE.BoxGeometry(.42, 1.12, .46), wood, s * from, .56, -3.2); add(terrace, new THREE.SphereGeometry(.13, 20, 14), lit(air, { tint: lamp.gold, shine: 1.6 }), s * from, 1.24, -3.2); for (let i = 0; i < many; i++) { one.position.set(s * (from + .42 + i * .4), .1, -3.2); one.updateMatrix(); rail.setMatrixAt(n++, one.matrix); } } terrace.add(rail);
  }
  // The open book on its stand. The page is the finding's own page, as it was scanned.
  const BOOK = { w: tallView ? 1.16 : 1.3, y: 1.14, z: -2.35, tilt: -1.02 }, book = new THREE.Group(); terrace.add(book); book.position.set(0, BOOK.y, BOOK.z); let faceOf = null, paper = null;
  const bent = (w, h, s) => { const g = new THREE.PlaneGeometry(w, h, 18, 1).translate(s * w / 2, 0, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = Math.abs(p.getX(i)) / w; p.setZ(i, .1 * Math.sin(Math.pow(t, .62) * Math.PI) * (1 - t * .35) + .012); } g.computeVertexNormals(); return g; };
  function buildBook(stone) {
    const { w } = BOOK, h = w * 1.283, hide = lit(air, { tint: "#1c2f7c", shine: 1.4 }), side = lit(air, { tint: "#e0cb98" }); book.rotation.x = BOOK.tilt + Math.PI / 2 - Math.PI / 2; add(book, new THREE.BoxGeometry(w * 2 + .1, h + .1, .04), hide, 0, 0, -.1); for (const s of [-1, 1]) add(book, new THREE.BoxGeometry(w, h, .08), side, s * w / 2, 0, -.045);
    add(book, bent(w, h, 1), lit(air, { map: sheet(paper), tint: lamp.page })); faceOf = add(book, bent(w, h, -1), lit(air, { map: sheet(paper), tint: lamp.page, self: 0 }));
    add(terrace, new THREE.CylinderGeometry(.34, .5, BOOK.y - .1, 28), lit(air, { map: stone, tint: lamp.stone, shine: .4 }), 0, (BOOK.y - .1) / 2, BOOK.z - .05);
  }
  const spring = V(); // where the thread leaves the page
  function setPage(page, at) {
    const src = leaves[`../../../src/components/books2029/royal/walk/art/leaf-${page}.webp`], { w } = BOOK, h = w * 1.283; spring.set(-w + w * at[0], h * (.5 - at[1]), .09).applyEuler(book.rotation).add(book.position);
    if (src) pictureOf(src).then(im => { if (gone.now) return; const map = sheet(canvasOf(im.width * 1.6, im.height * 1.6, (g, W, H) => { g.drawImage(paper, 0, 0, W, H); g.globalCompositeOperation = "multiply"; g.drawImage(im, 0, 0, W, H); })); faceOf.material.uniforms.map.value.dispose(); faceOf.material.uniforms.map.value = map; dirty = true; });
  }

  let places = new Map(), thread = null, cover = null, ready = false, dirty = true, frame, last = performance.now();
  const s = { t: 1, long: 2.6, from: null, to: null, at: "home", clock: 0, grow: 0, open: 0, tx: 0, ty: 0, x: 0, y: 0, cover: [0, .3], shown: [0, .3], fovA: FOV, fovB: FOV, hop: 0, born: 0, reveal: 0, heavy: 0, slow: .016 };
  function make(id, spec, instant) {
    const old = places.get(id); if (old) { valley.remove(old.hold); release(old.hold); } const [x, z] = spots[id], hold = new THREE.Group(), body = MAKE[id](air, lamp, spec, { cover }), y = height(x, z), k = id === "tree" ? (tallView ? 1.5 : 1.3) : 1; body.group.scale.setScalar(k); body.tall *= k; body.wide *= k; hold.position.set(x, y, z); hold.rotation.y = tallView ? 0 : Math.atan2(-x, 5 - z) * .55; hold.add(body.group);
    const halo = add(hold, new THREE.PlaneGeometry(body.wide * 2.3, body.tall * 2.1), lit(air, { map: glowMap, tint: lamp.glow === .62 ? "#ffb765" : lamp.road, self: .55, clear: true, alpha: lamp.glow * .55 }), 0, body.tall * .5, -4.4); halo.renderOrder = -1; const pool = add(hold, new THREE.PlaneGeometry(body.wide * 2.2, body.wide * 1.7), lit(air, { map: glowMap, tint: lamp.road, self: .4, clear: true, alpha: lamp.glow * .7 }), 0, .1, 1); pool.rotation.x = -Math.PI / 2;
    valley.add(hold); const p = { id, hold, ...body, x, y, z, born: instant ? 1 : 0, road: old?.road || null }; places.set(id, p); return p;
  }
  function road(p) {
    const curve = new THREE.CatmullRomCurve3([V(p.x * .1, 0, -9), V(p.x * .22, 0, -15), V(p.x * .62 + Math.sin(p.z) * 1.6, 0, mix(-15, p.z, .5)), V(p.x, 0, p.z + 5.4)]), N = 56, at = [], uv = [], index = [], c = V(), d = V();
    for (let i = 0; i <= N; i++) { curve.getPoint(i / N, c); curve.getTangent(i / N, d); const w = mix(.3, .55, i / N); for (const k of [-1, 1]) { const x = c.x - d.z * k * w, z = c.z + d.x * k * w; at.push(x, Math.max(height(x, z), height(c.x, c.z)) + .12, z); uv.push(i / N, (k + 1) / 2); } if (i) { const q = i * 2; index.push(q - 2, q - 1, q, q - 1, q + 1, q); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); const m = add(valley, g, golden({ flat: true })); p.road = m; return m;
  }
  const strand = (points, r) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 70, r, 7); return new THREE.Mesh(g, golden()); };
  // An arc keeps the same width on the screen near the book and far in the valley.
  const even = mesh => { const g = mesh.geometry, p = g.attributes.position, ring = 8, c = V(), v = V(); for (let i = 0; i <= 70; i++) { c.set(0, 0, 0); for (let k = 0; k < 7; k++) c.add(v.fromBufferAttribute(p, i * ring + k)); c.divideScalar(7); const w = clamp(Math.hypot(c.x, c.y - 5, c.z - 4) * .0024, .014, .2); for (let k = 0; k < ring; k++) { v.fromBufferAttribute(p, i * ring + k).sub(c).setLength(w).add(c); p.setXYZ(i * ring + k, v.x, v.y, v.z); } } return mesh; };
  function show(spec, instant) {
    for (const p of places.values()) { valley.remove(p.hold); release(p.hold); if (p.road) { valley.remove(p.road); release(p.road); } } places = new Map(); arc(null);
    setPage(spec.page, spec.spring || [.5, .42]); if (thread) { terrace.remove(thread); release(thread); }
    thread = strand([spring.clone(), spring.clone().add(V(0, .34, -.12)), V(0, BOOK.y + .72, BOOK.z - .75), V(.12, .55, -4.2), V(0, -4, -5.8), V(0, GROUND + .2, -10)], tallView ? .02 : .018); terrace.add(thread);
    ORDER.filter(id => spec.places[id]).forEach(id => { const p = make(id, spec.places[id], instant); road(p); }); s.born = instant || calm ? 9 : 0; s.reveal = 0; if (s.born) places.forEach(p => { p.born = 1; }); dirty = true;
  }
  // A journey in the air: every step taken stays visible behind you.
  const top = id => { if (id === "home") return V(0, -1.4, -6.4); const p = places.get(id); return p ? V(p.x, p.y + p.tall * .86, p.z + .8) : null; };
  function arc(list) { arcs.children.slice().forEach(m => { arcs.remove(m); release(m); }); if (list) list.forEach(([a, b], i) => { const A = top(a), B = top(b); if (!A || !B) return; const mid = A.clone().lerp(B, .5); mid.y = Math.max(A.y, B.y) + 3 + A.distanceTo(B) * .14; const m = even(strand([A, A.clone().lerp(mid, .5).setY(mix(A.y, mid.y, .72)), mid, mid.clone().lerp(B, .5).setY(mix(mid.y, B.y, .28)), B], .11)); m.material.uniforms.uGrow.value = i === list.length - 1 && !calm ? 0 : 1; m.material.uniforms.uDim.value = i === list.length - 1 ? 1 : .55; m.userData.last = i === list.length - 1; arcs.add(m); }); s.hop = 0; dirty = true; }

  const half = fov => Math.tan(fov / 2 * Math.PI / 180);
  function view(id) {
    if (id === "home") return { eye: V(0, tallView ? 6 : 5.6, tallView ? 4.1 : 4.8), look: V(0, tallView ? -4.6 : -6.4, tallView ? -29 : -34), fov: FOV, flame: V(-.3, 3.1, -1), reach: 3.2 };
    if (id === "page") return { eye: V(spring.x, spring.y + 1.15, spring.z + .72), look: spring.clone(), fov: NEAR, flame: V(spring.x, spring.y + .8, spring.z + .5), reach: 1.4 };
    const p = places.get(id); if (!p) return view("home"); const fy = 1 - s.cover[1] - .13, fx = 1 - s.cover[0], k = half(NEAR), d = Math.max(p.tall / 2 / (k * fy), p.wide / 2 / (k * camera.aspect * fx)) * (tallView ? 1.04 : 1.1) + 1.6, yaw = p.hold.rotation.y, dir = V(Math.sin(yaw), 0, Math.cos(yaw)), mid = V(p.x, p.y + p.tall * .47, p.z);
    return { eye: mid.clone().addScaledVector(dir, d).add(V(0, Math.min(2.6, d * .1), 0)), look: mid, fov: NEAR, flame: mid.clone().addScaledVector(dir, 5.5).add(V(1.6, p.tall * .3, 0)), reach: 11 };
  }
  const eye = V(), look = V();
  function pose() {
    const k = ease(s.t), A = s.from, B = s.to; eye.lerpVectors(A.eye, B.eye, k); look.lerpVectors(A.look, B.look, ease(s.t, 0, .86)); const far = A.eye.distanceTo(B.eye); eye.y += Math.sin(Math.PI * k) * Math.min(7, far * .13); if (s.at === "home") { eye.x += s.x * .5; eye.y -= s.y * .24; look.x += s.x * 3.4; } else { eye.x += s.x * far * .02; }
    camera.position.copy(eye); camera.lookAt(look); camera.fov = mix(A.fov, B.fov, k); const w = host.clientWidth, h = host.clientHeight; camera.setViewOffset(w, h, -w * s.shown[0] / 2, h * (s.shown[1] - .06) / 2, w, h); camera.updateProjectionMatrix(); air.uFlame.value.lerpVectors(A.flame, B.flame, k); air.uReach.value = mix(A.reach, B.reach, k);
  }
  // A place that stands between the visitor and the one being visited steps down while the visit lasts.
  const clear = id => { const p = places.get(id), a = s.to.eye; places.forEach(q => { q.low = 0; if (!p || q === p) return; const dx = p.x - a.x, dz = p.z - a.z, long = Math.hypot(dx, dz), along = ((q.x - a.x) * dx + (q.z - a.z) * dz) / long, off = Math.abs((q.x - a.x) * dz - (q.z - a.z) * dx) / long; if (along > -q.wide * .6 && along < long - p.wide * .3 && off < q.wide * .8 + (p.wide * .5) * clamp(along / long)) q.low = 1; }); };
  function go(id, { jump, slow } = {}) {
    const now = s.to ? { eye: eye.clone(), look: look.clone(), fov: camera.fov, flame: air.uFlame.value.clone(), reach: air.uReach.value } : view(id); s.at = id; s.from = jump || calm ? view(id) : now; s.to = view(id); clear(id); s.t = jump || calm ? 1 : 0; s.long = slow || clamp(1.5 + s.from.eye.distanceTo(s.to.eye) * .03, 1.6, 3.4); s.reveal = calm ? 1 : 0; dirty = true; if (s.t === 1) onRest?.(id);
  }
  function tick(now) {
    if (gone.now) return; frame = requestAnimationFrame(tick); if (document.hidden || !ready || !s.to) { last = now; return; } const real = (now - last) / 1000, dt = Math.min(.1, real); last = now; s.clock += dt; uTime.value = calm ? 0 : s.clock; let moving = dirty; dirty = false;
    if (s.t < 1) { s.t = Math.min(1, s.t + dt / s.long); moving = true; if (s.t === 1) onRest?.(s.at); }
    for (const i of [0, 1]) if (Math.abs(s.cover[i] - s.shown[i]) > .001) { s.shown[i] = calm ? s.cover[i] : mix(s.shown[i], s.cover[i], Math.min(1, dt * 5)); moving = true; }
    if (Math.abs(s.tx - s.x) + Math.abs(s.ty - s.y) > .002) { s.x = mix(s.x, s.tx, Math.min(1, dt * 4)); s.y = mix(s.y, s.ty, Math.min(1, dt * 4)); moving = true; }
    if (s.born < 6) { s.born += dt; moving = true; } let i = 0; const grown = ease(s.born, .1, 1.3); thread.material.uniforms.uGrow.value = grown; places.forEach(p => { const from = 1 + i * .22; if (p.road) p.road.material.uniforms.uGrow.value = ease(s.born, from, from + 1.3); p.born = Math.max(p.born, ease(s.born, from + .75, from + 1.7)); const want = p.low ? 1 : 0; if (p.sunk !== want) { const now = p.sunk || 0; p.sunk = calm ? want : Math.abs(want - now) < .01 ? want : mix(now, want, Math.min(1, dt * (want ? 2.6 : 2))); moving = true; } const tallness = p.born * (1 - (p.sunk || 0)); p.hold.scale.setScalar(Math.max(.001, tallness)); p.hold.visible = tallness > .01; i++; });
    if (s.t > .82 && s.reveal < 1) { s.reveal = calm ? 1 : Math.min(1, s.reveal + dt / 2.6); moving = true; } places.forEach(p => { p.reveal?.(p.id === s.at ? s.reveal : calm ? 1 : .001); if (!calm) p.move?.(s.clock); });
    const tail = arcs.children.find(m => m.userData.last); if (tail && s.hop < 1) { s.hop = calm ? 1 : Math.min(1, s.hop + dt / 1.7); tail.material.uniforms.uGrow.value = ease(s.hop); moving = true; }
    if (!moving && calm) return; pose(); terrace.visible = !(s.t === 1 && s.at !== "home" && s.at !== "page") && (camera.position.z < 5.2 || s.at === "home" || s.at === "page"); renderer.render(scene, camera); onMove?.(s.at, s.t); s.slow = s.slow * .85 + Math.min(.2, real) * .15; if (s.slow > .042 && ++s.heavy > 16 && renderer.getPixelRatio() > 1) { renderer.setPixelRatio(Math.max(1, renderer.getPixelRatio() - .35)); s.heavy = 0; size(); }
  }
  function size() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; if (s.to) { s.to = view(s.at); clear(s.at); if (s.t === 1) s.from = s.to; } dirty = true; }
  const watch = new ResizeObserver(size); watch.observe(host);
  const caster = new THREE.Raycaster(), point = new THREE.Vector2(), press = { x: 0, y: 0, on: false };
  const down = e => { press.x = e.clientX; press.y = e.clientY; press.on = true; }, move = e => { const r = host.getBoundingClientRect(); if (e.pointerType !== "mouse" && !press.on) return; if (e.pointerType === "mouse") { s.tx = (e.clientX - r.left) / r.width * 2 - 1; s.ty = (e.clientY - r.top) / r.height * 2 - 1; } else { s.tx = clamp(-(e.clientX - press.x) / r.width * 2.4, -1, 1); s.ty = clamp(-(e.clientY - press.y) / r.height * 2, -1, 1); } dirty = true; };
  const up = e => { const was = press.on; press.on = false; if (e.pointerType !== "mouse") { s.tx = 0; s.ty = 0; } if (!was || e.type !== "pointerup" || Math.hypot(e.clientX - press.x, e.clientY - press.y) > 9 || s.t < 1) return; const r = host.getBoundingClientRect(); point.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); caster.setFromCamera(point, camera);
    if (s.at === "home" && caster.intersectObjects(book.children, true)[0]) { onPick?.("page"); return; } const all = [...places.values()], hit = caster.intersectObjects(all.map(p => p.group), true)[0]; if (!hit) return; let o = hit.object, item = null; while (o && !all.some(p => p.group === o)) { item ||= o.userData.item; o = o.parent; } onPick?.(all.find(p => p.group === o).id, item); };
  for (const [name, f] of [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", up], ["pointerleave", up]]) host.addEventListener(name, f);
  const lost = e => e.preventDefault(), back = () => { dirty = true; }; renderer.domElement.addEventListener("webglcontextlost", lost); renderer.domElement.addEventListener("webglcontextrestored", back);
  const dot = V(), api = {
    go, show, arc, set: (id, spec) => { if (!spots[id]) return; const had = places.get(id), p = make(id, spec, true); if (!had) { road(p); p.road.material.uniforms.uGrow.value = 1; } dirty = true; }, get at() { return s.at; }, get still() { return s.t === 1; },
    cover: (x, y) => { s.cover = [x, y]; if (!ready || calm) s.shown = [x, y]; if (s.to && s.at !== "home" && s.at !== "page") { s.to = view(s.at); clear(s.at); if (s.t === 1) s.from = s.to; } dirty = true; },
    // Where the foot of each place stands on the screen, for its name.
    where: () => [...places.values()].map(p => { dot.set(p.x, p.y - .3, p.z + 2.4).project(camera); return [p.id, (dot.x + 1) / 2, (1 - dot.y) / 2, p.born]; }),
    stop() { gone.now = true; cancelAnimationFrame(frame); watch.disconnect(); for (const [name, f] of [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", up], ["pointerleave", up]]) host.removeEventListener(name, f); release(scene); renderer.dispose(); renderer.domElement.remove(); } };
  api.ready = (async () => { const [far, coverIm, paperIm, grain] = await Promise.all([lamp.far, coverArt, paperArt, grainArt].map(pictureOf).concat(document.fonts?.load("800 40px Rubik", "אב1"), document.fonts?.load("600 40px Rubik", "אב1"), document.fonts?.load("500 40px Rubik", "אב1"))); if (gone.now) return; cover = coverIm; paper = paperIm; const stone = sheet(masonry(grain)); stone.wrapS = stone.wrapT = THREE.RepeatWrapping; air.uFar.value.set(...lamp.reach); air.uAmb.value.set(...lamp.amb); air.uFire.value.set(...lamp.fire); buildSky(far); buildLand(stone); buildBook(stone); size(); ready = true; })();
  frame = requestAnimationFrame(tick); return api;
}

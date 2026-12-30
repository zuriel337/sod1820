// The activity hall of /stats (ZURIEL 337, 24-25.12.2026). Every object is a measured quantity: nothing here is decoration pretending to be data.
// Drawing only: it takes the model of activityHallModel2029.js and never reads by itself. It is loaded only after a press.
import * as THREE from "three";

// metres
const R = { dais: 3.4, globes: 6.4, pillars: 10.4, wall: 16.6, floor: 17, towers: 22.5, crown: 7.4 };
const PILLAR_MAX = 7.2, TOWER_MAX = 11, CROWN_Y = 12.4;
const TAU = Math.PI * 2;
export const LIGHTS = {
  night: { bg: 0x050b1d, ground: 0x040917, floor: '#0f2045', line: '#c79a4a', stone: 0x2b57b8, metal: 0xe0ad4e, wall: 0x2a4a8c, tower: 0x6f8195, lamp: '#37b6e6', spark: 0xffd98a, flame: 0xffc266, book: 0xf3dfb4, msg: 0x9fd0ff, globe: 0x0a7fb8, key: 0xfff1dc, keyI: 2.6, sky: 0x6a7fc0, earth: 0x0e1c3c, hemi: .75, env: .55, expo: 1.08, add: true, mirror: .7 },
  day: { bg: 0xeaf1fb, ground: 0xdde7f5, floor: '#cfdcf0', line: '#a8791d', stone: 0x2f62d6, metal: 0xc9973a, wall: 0xe3eaf6, tower: 0x8b9bb0, lamp: '#1d6fc4', spark: 0xb87a10, flame: 0xe08a1c, book: 0xfff6e0, msg: 0x2f6fd0, globe: 0x0b7fae, key: 0xfff4e0, keyI: 2.7, sky: 0xffffff, earth: 0xb9c7de, hemi: .85, env: .6, expo: .95, add: false, mirror: .88 },
  parchment: { bg: 0xf3e2c0, ground: 0xe9d3a8, floor: '#e6cb97', line: '#a8791d', stone: 0x2d56b0, metal: 0xc9973a, wall: 0xe0c287, tower: 0x8b9bb0, lamp: '#1f62a8', spark: 0xb07a14, flame: 0xd07414, book: 0xfffaf0, msg: 0x2d5fb0, globe: 0x0b7392, key: 0xffe6bd, keyI: 2.6, sky: 0xfff3da, earth: 0xc79f62, hemi: .8, env: .55, expo: .95, add: false, mirror: .88 },
};
export const VIEWS = {
  site: { t: [0, 5.2, 0], az: .0, el: .3, d: 39 },
  sections: { t: [0, 3, -.5], az: .3, el: .42, d: 31 },
  numbers: { t: [0, 1.5, 0], az: -.42, el: .44, d: 16.5 },
  open: { t: [0, .4, 3.5], az: -.12, el: .72, d: 27 },
  added: { t: [0, 3, 0], az: .22, el: .5, d: 17.5 },
  crawlers: { t: [0, 3.4, -10], az: 2.5, el: .34, d: 40 },
  since: { t: [0, 11.6, 0], az: .12, el: -.04, d: 27 },
};
const rng = s => () => ((s = Math.imul(s ^ s >>> 15, 2246822507) + 0x9e3779b9 | 0), ((s ^ s >>> 13) >>> 0) / 4294967296);
const ease = x => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
const polar = (r, a, y = 0) => new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), k = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  k.addColorStop(0, '#fff'); k.addColorStop(.18, 'rgba(255,255,255,.85)'); k.addColorStop(.45, 'rgba(255,255,255,.22)'); k.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = k; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}
function floorTexture(L, size) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), u = size / 2 / R.floor, rand = rng(7);
  g.fillStyle = L.floor; g.fillRect(0, 0, size, size); g.translate(size / 2, size / 2);
  for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${rand() > .5 ? '255,235,200' : '20,10,0'},${.012 + rand() * .03})`; g.fillRect((rand() - .5) * size, (rand() - .5) * size, 2 + rand() * 26, 1 + rand() * 2); }
  g.strokeStyle = L.line; g.fillStyle = L.line;
  const ring = (r, w, a = 1) => { g.globalAlpha = a; g.lineWidth = w * u; g.beginPath(); g.arc(0, 0, r * u, 0, TAU); g.stroke(); };
  ring(R.dais + .35, .07); ring(5.1, .03, .6); ring(7.7, .03, .6); ring(8.7, .1); ring(9, .03, .7); ring(11.9, .03, .7); ring(12.2, .1); ring(16.3, .12);
  g.globalAlpha = .34; g.lineWidth = .025 * u;
  for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 12.2 * u, Math.sin(a) * 12.2 * u); g.lineTo(Math.cos(a) * 16.3 * u, Math.sin(a) * 16.3 * u); g.stroke(); }
  // twelve-point star between the dais and the pillars
  g.globalAlpha = .8; g.lineWidth = .045 * u; g.beginPath();
  for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, r = (i % 2 ? 4.7 : 8.6) * u; g[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } g.stroke();
  g.globalAlpha = .1; g.fill(); g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function flutedShaft() { // unit height, base at 0; sixteen real flutes
  const geo = new THREE.CylinderGeometry(.5, .56, 1, 96, 1, true); geo.translate(0, .5, 0);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 - .1 * Math.abs(Math.sin(a * 8)) ** .7; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  geo.computeVertexNormals(); return geo;
}
const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

export function createHall({ canvas, data, calm, light = 'night', onFrame }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .5, 160);
  const world = new THREE.Group(), mirror = new THREE.Group(); mirror.scale.y = -1; mirror.position.y = -.02; scene.add(world, mirror);
  const mat = o => new THREE.MeshStandardMaterial(o);
  const M = {
    stone: mat({ roughness: .3, metalness: .15 }), metal: mat({ roughness: .27, metalness: 1 }), wall: mat({ roughness: .75 }),
    tower: mat({ roughness: .42, metalness: .75 }), lamp: mat({ roughness: .4 }), globe: mat({ roughness: .35 }), fire: mat({ roughness: .4 }),
    book: mat({ roughness: .7 }), cover: mat({ roughness: .5, color: 0x2b57b8 }), msg: mat({ roughness: .3 }), wax: mat({ roughness: .6, color: 0xf2e2c2 }), floor: mat({ roughness: .5, metalness: .05, transparent: true }), ground: new THREE.MeshPhysicalMaterial({ roughness: 1, specularIntensity: 0 }),
  };
  const glow = glowTexture(), hits = [], anims = [];
  const hemi = new THREE.HemisphereLight(), key = new THREE.DirectionalLight(), heart = new THREE.PointLight(0xe6edff, 0, 26, 2);
  key.position.set(-14, 24, 17); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.normalBias = .05;
  Object.assign(key.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 5, far: 70 }); heart.position.y = 3.4; scene.add(hemi, key, heart);

  const inst = (geo, m, n, shadow = true, reflect = true) => {
    const x = new THREE.InstancedMesh(geo, m, n); x.castShadow = shadow; x.receiveShadow = true; x.frustumCulled = false; world.add(x);
    if (reflect) { const y = new THREE.InstancedMesh(geo, m, 1); y.instanceMatrix = x.instanceMatrix; y.count = n; y.frustumCulled = false; mirror.add(y); x.userData.twin = y; }
    return x;
  };
  const O = new THREE.Object3D();
  const put = (m, i, pos, s = 1, ry = 0, rx = 0) => { O.position.copy(pos); O.rotation.set(rx, ry, 0, 'YXZ'); Array.isArray(s) ? O.scale.set(...s) : O.scale.setScalar(s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.instanceMatrix.needsUpdate = true; };
  const points = (n, size, reflect = true) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ map: glow, size, transparent: true, depthWrite: false, sizeAttenuation: true }), p = new THREE.Points(g, m); p.frustumCulled = false; world.add(p);
    if (reflect) { const q = new THREE.Points(g, m); q.frustumCulled = false; mirror.add(q); } return p;
  };

  // ground, floor, wall and steps
  const ground = new THREE.Mesh(new THREE.CircleGeometry(90, 64), M.ground); ground.rotation.x = -Math.PI / 2; ground.position.y = -.62; ground.receiveShadow = true; scene.add(ground);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R.floor, 128), M.floor); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const under = new THREE.Mesh(new THREE.CylinderGeometry(R.floor, R.floor + .5, .6, 128, 1, true), M.metal); under.position.y = -.31; scene.add(under);
  const gate = .42, arc = (r0, r1, h) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, gate, TAU - gate, false); s.absarc(0, 0, r0, TAU - gate, gate, true); const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 120 }); g.rotateX(-Math.PI / 2); g.rotateY(-Math.PI / 2); return g; };
  const wall = new THREE.Mesh(arc(R.wall - .28, R.wall + .1, 1.25), M.wall), cope = new THREE.Mesh(arc(R.wall - .4, R.wall + .22, .14), M.metal); cope.position.y = 1.25;
  for (const m of [wall, cope]) { m.castShadow = m.receiveShadow = true; world.add(m); }

  // sections: one pillar each, height = page views in the window
  const nS = data.sections.length, sA = i => Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (TAU / nS) * .925; // the tallest stands at the far end, facing the gate
  const S = { base: inst(lathe([[0, 0], [.95, 0], [.95, .22], [.78, .28], [.8, .4], [.66, .5], [0, .5]]), M.metal, nS), shaft: inst(flutedShaft(), M.stone, nS), cap: inst(lathe([[0, 0], [.52, 0], [.6, .1], [.54, .18], [.82, .5], [.86, .52], [.86, .68], [0, .68]]), M.metal, nS), ball: inst(new THREE.SphereGeometry(.27, 24, 16), M.fire, nS) };
  const flameS = points(nS, 2.2), hS = new Array(nS).fill(.05);
  const setSection = (i, h) => { hS[i] = h; const p = polar(R.pillars, sA(i)), on = h > .06 ? 1 : 0; put(S.base, i, p, 1); put(S.shaft, i, p.clone().setY(.5), [1.12, Math.max(h, .001), 1.12]); put(S.cap, i, p.clone().setY(.5 + h), on || .001); put(S.ball, i, p.clone().setY(1.43 + h), on || .001); flameS.geometry.attributes.position.setXYZ(i, p.x, on ? 1.43 + h : -50, p.z); flameS.geometry.attributes.position.needsUpdate = true; };

  // numbers: a lamp on a pedestal; every new expression is a small light around its lamp
  const nG = data.globes.length, gA = i => i / nG * TAU + .31, sat = data.globes.flatMap((g, i) => g.words.map((w, j) => [i, j, g.words.length]));
  const G = { ped: inst(lathe([[0, 0], [.5, 0], [.5, .12], [.3, .2], [.24, .8], [.42, 1], [.42, 1.08], [0, 1.08]]), M.metal, nG), globe: inst(new THREE.SphereGeometry(.38, 32, 20), M.globe, nG), sat: inst(new THREE.SphereGeometry(.085, 12, 8), M.lamp, sat.length, false) };
  const globeSize = g => g.level == null ? .85 : [1.42, 1.12, .85][g.level], globePos = i => polar(R.globes, gA(i), 1.95);
  data.globes.forEach((g, i) => put(G.ped, i, polar(R.globes, gA(i)), 1));
  const flameG = points(nG, 2.6); data.globes.forEach((g, i) => { const p = globePos(i); flameG.geometry.attributes.position.setXYZ(i, p.x, p.y, p.z); });

  // everything that was opened, even once: one candle per item, taller when opened more
  const nC = data.open.total, rings = [12.85, 13.7, 14.55, 15.4], per = rings.map(r => Math.round(nC * r / rings.reduce((a, b) => a + b))); per[3] += nC - per.reduce((a, b) => a + b);
  const cPos = []; rings.forEach((r, k) => { for (let i = 0; i < per[k]; i++) cPos.push(polar(r, (i + k * .5) / per[k] * TAU)); });
  const order = cPos.map((p, i) => i).sort((a, b) => Math.abs(Math.atan2(cPos[a].x, cPos[a].z)) - Math.abs(Math.atan2(cPos[b].x, cPos[b].z)));
  const candles = inst(new THREE.CylinderGeometry(.085, .105, 1, 12).translate(0, .5, 0), M.wax, nC, true), flameC = points(nC, .85), cTop = [];
  const byOpen = data.open.items.map((x, i) => i).sort((a, b) => data.open.items[b][2] - data.open.items[a][2]);
  order.forEach((slot, rank) => { const it = data.open.items[byOpen[rank]], h = .24 + (it ? Math.sqrt(it[2]) * .17 : 0), p = cPos[slot]; put(candles, slot, p, [1, h, 1]); cTop[slot] = { h, item: it }; flameC.geometry.attributes.position.setXYZ(slot, p.x, h + .1, p.z); });

  // added: one light per message, one book per post, one scroll per code
  const max = k => Math.max(0, ...Object.values(data.windows).map(w => w.added[k])), nM = max('community_messages'), nB = max('posts'), nK = max('codes');
  const dais = new THREE.Mesh(lathe([[0, 0], [R.dais, 0], [R.dais, .16], [R.dais - .4, .16], [R.dais - .4, .32], [R.dais - .8, .32], [R.dais - .8, .48], [0, .48]], 96), M.wall); dais.castShadow = dais.receiveShadow = true; world.add(dais);
  const urn = new THREE.Mesh(lathe([[0, .48], [.8, .48], [.8, .6], [.42, .72], [.3, 1.05], [.62, 1.35], [1.02, 1.75], [1.08, 1.95], [.98, 1.98], [.5, 1.6], [0, 1.5]], 64), M.metal); urn.castShadow = true; world.add(urn);
  const A = { msg: inst(new THREE.SphereGeometry(.085, 12, 8), M.msg, nM, false), page: inst(new THREE.BoxGeometry(.4, .1, .52), M.book, nB), cover: inst(new THREE.BoxGeometry(.46, .05, .58), M.cover, nB), code: inst(new THREE.CylinderGeometry(.09, .09, .62, 16), M.lamp, nK) }, flameM = points(nM, .75, false);
  let cnt = { m: 0, b: 0, k: 0 };
  const setAdded = (t = 0) => {
    const P = flameM.geometry.attributes.position, m = Math.round(cnt.m), b = Math.round(cnt.b), k = Math.round(cnt.k);
    for (let i = 0; i < nM; i++) { const on = i < m, u = m > 1 ? i / (m - 1) : 0, a = i * 2.39996 * .5 + t * .22 + (i % 2) * Math.PI, y = 2.1 + u * 5.2, r = .45 + 1.45 * Math.sin(u * Math.PI * .62 + .25); const p = polar(r, a, y); put(A.msg, i, p, on ? 1 : .001, a); P.setXYZ(i, p.x, on ? y : -50, p.z); }
    P.needsUpdate = true;
    for (let i = 0; i < nB; i++) { const s = i < b ? 1 : .001, spots = 10, lay = Math.floor(i / spots), a = (i % spots) / spots * TAU + lay * .12, p = polar(2.15, a, .53 + lay * .16); put(A.cover, i, p, s, a); put(A.page, i, p.clone().setY(p.y + .06), s, a); }
    for (let i = 0; i < nK; i++) put(A.code, i, polar(3.2, i / nK * TAU + .3, .5), i < k ? 1 : .001, 0);
  };

  // machines stand outside the wall, on their own scale
  const nT = data.bots.length, tA = i => Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .335, hT = new Array(nT).fill(.05);
  const T = { body: inst(new THREE.CylinderGeometry(.62, .86, 1, 8).translate(0, .5, 0), M.tower, nT, true, false), head: inst(new THREE.CylinderGeometry(.92, .7, .34, 8), M.tower, nT, true, false), lamp: inst(new THREE.CylinderGeometry(.42, .42, .5, 8), M.lamp, nT, false, false), roof: inst(new THREE.ConeGeometry(.95, .7, 8), M.tower, nT, true, false) }, flameT = points(nT, 3, false);
  const setTower = (i, h) => { hT[i] = h; const p = polar(R.towers, tA(i), -.62), s = h > .03 ? 1 : .001; put(T.body, i, p, [s, Math.max(h, .001), s]); put(T.head, i, p.clone().setY(h - .5), s); put(T.lamp, i, p.clone().setY(h - .08), s); put(T.roof, i, p.clone().setY(h + .52), s); flameT.geometry.attributes.position.setXYZ(i, p.x, s === 1 ? h - .05 : -50, p.z); flameT.geometry.attributes.position.needsUpdate = true; };

  // since 2015: a crown of light, one spark for every thousand page views
  const nX = Math.floor(data.since.views / 1000), crown = points(nX, .17, false), rr = rng(1820), cp = crown.geometry.attributes.position;
  for (let i = 0; i < nX; i++) {
    const a = rr() * TAU, tooth = Math.abs(((a / TAU * 12) % 1) - .5) * 2, top = .75 + 2.5 * tooth ** 1.6; let y, r;
    if (rr() < .3) { y = rr() * .34; r = R.crown + (rr() - .5) * .16; } else if (rr() < .12) { const q = .16 * Math.cbrt(rr()), b = rr() * TAU; y = 3.4 + Math.sin(b) * q * 1.4; const a2 = Math.round(a / TAU * 12) / 12 * TAU; r = R.crown + .5 + Math.cos(b) * q; cp.setXYZ(i, Math.sin(a2 + Math.cos(b) * q * .14) * r, y, Math.cos(a2 + Math.cos(b) * q * .14) * r); continue; }
    else { y = .34 + (rr() ** .72) * (top - .34); r = R.crown + y * .15 + (rr() - .5) * .07; }
    cp.setXYZ(i, Math.sin(a) * r, y, Math.cos(a) * r);
  }
  crown.position.y = CROWN_Y;

  // tap targets
  const hitMat = new THREE.MeshBasicMaterial(), hit = (kind, i, r, pos, h) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 8).translate(0, .5, 0), hitMat); m.position.copy(pos); m.scale.y = h; m.userData = { kind, i }; m.updateMatrixWorld(); hits.push(m); return m; };
  const hitS = data.sections.map((x, i) => hit('section', i, 1.05, polar(R.pillars, sA(i)), 1)), hitT = data.bots.map((x, i) => hit('bot', i, 1.3, polar(R.towers, tA(i), -.6), 1));
  data.globes.forEach((x, i) => hit('globe', i, .85, polar(R.globes, gA(i)), 2.8)); cPos.forEach((p, i) => hit('candle', i, .34, p, 1.2)); hit('added', 0, 1.7, new THREE.Vector3(0, .4, 0), 7); hit('crown', 0, R.crown + .6, new THREE.Vector3(0, CROWN_Y, 0), 4);

  // window change: everything grows from where it stands
  let W = null;
  const setWindow = (h, instant) => {
    W = data.windows[h]; const sMax = Math.max(1, ...W.sections), tMax = Math.max(1, ...W.bots), s0 = [...hS], t0 = [...hT], c0 = { ...cnt }, to = { m: W.added.community_messages, b: W.added.posts, k: W.added.codes };
    const step = u => { const e = ease(u); W.sections.forEach((v, i) => setSection(i, s0[i] + ((v ? .25 + v / sMax * PILLAR_MAX : .02) - s0[i]) * e)); W.bots.forEach((v, i) => setTower(i, t0[i] + ((v ? .35 + v / tMax * TOWER_MAX : .02) - t0[i]) * e)); for (const k in cnt) cnt[k] = c0[k] + (to[k] - c0[k]) * e; setAdded(clock); renderer.shadowMap.needsUpdate = true; hitS.forEach((m, i) => { m.scale.y = 2 + hS[i]; m.updateMatrixWorld(); }); hitT.forEach((m, i) => { m.scale.y = 1.6 + hT[i]; m.updateMatrixWorld(); }); };
    if (instant || calm) return step(1), wake(); anims.push({ t: 0, d: 1.25, step }); wake();
  };

  let env;
  const setLight = name => {
    const L = LIGHTS[name]; scene.background = new THREE.Color(L.bg); scene.fog = new THREE.Fog(L.bg, 46, 98);
    M.stone.color.set(L.stone); M.metal.color.set(L.metal); M.wall.color.set(L.wall); M.tower.color.set(L.tower); M.globe.color.set(L.globe); M.globe.emissive.set(L.globe); M.globe.emissiveIntensity = L.add ? .85 : .25; M.wax.color.set(L.add ? 0xf2e2c2 : 0xcf8f2a); M.fire.color.set(L.flame); M.fire.emissive.set(L.flame); M.fire.emissiveIntensity = L.add ? .8 : .25; M.book.color.set(L.book); M.msg.color.set(L.msg); M.msg.emissive.set(L.msg); M.msg.emissiveIntensity = L.add ? .9 : .15; M.lamp.color.set(L.lamp); M.lamp.emissive.set(L.lamp); M.lamp.emissiveIntensity = L.add ? .55 : .15; M.ground.color.set(L.ground);
    M.floor.map?.dispose(); M.floor.map = floorTexture(L, 2048); M.floor.opacity = L.mirror; M.floor.needsUpdate = true;
    hemi.color.set(L.sky); hemi.groundColor.set(L.earth); hemi.intensity = L.hemi; key.color.set(L.key); key.intensity = L.keyI; heart.intensity = L.add ? 46 : 0; heart.visible = L.add; renderer.toneMappingExposure = L.expo;
    const tint = (p, c, o) => { p.material.color.set(c); p.material.opacity = o; p.material.blending = L.add ? THREE.AdditiveBlending : THREE.NormalBlending; p.material.toneMapped = false; p.material.needsUpdate = true; };
    tint(flameS, L.flame, L.add ? .75 : .3); tint(flameG, L.globe, L.add ? .75 : .2); tint(flameC, L.flame, L.add ? .9 : .75); tint(flameM, L.msg, L.add ? .55 : .3); tint(flameT, L.lamp, L.add ? .5 : .2); tint(crown, L.spark, L.add ? .8 : .92);
    const room = new THREE.Scene(), box = (w, h, d, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); room.add(m); };
    const shell = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(L.add ? 0x142a58 : L.bg), side: THREE.BackSide })); room.add(shell);
    box(14, 3, 14, 0, 20, 0, L.key, L.add ? 7 : 3); box(3, 14, 8, -20, 6, 6, L.key, L.add ? 5 : 2); box(3, 10, 6, 20, 5, -4, L.sky, L.add ? 3 : 2); box(8, 8, 2, 4, 5, 22, L.key, L.add ? 2.4 : 1.6);
    const pm = new THREE.PMREMGenerator(renderer); env?.dispose(); env = pm.fromScene(room, .03); scene.environment = env.texture; scene.environmentIntensity = L.env; pm.dispose(); renderer.shadowMap.needsUpdate = true; wake();
  };

  // camera
  let w = 1, h = 1, pad = 0, view = 'site', spin = 0, tilt = 0, flight = null, dpr = Math.min(devicePixelRatio, 2);
  const cam = structuredClone(VIEWS.site), look = new THREE.Vector3();
  const resize = (W2, H2, side) => { w = W2; h = H2; pad = side; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); const free = w - pad, a = free / h, half = Math.tan(19 * Math.PI / 180) * Math.max(1, 1.32 / a); camera.fov = Math.min(78, 2 * Math.atan(half) * 180 / Math.PI); camera.aspect = w / h; pad ? camera.setViewOffset(w, h, pad / 2, 0, w, h) : camera.clearViewOffset(); camera.updateProjectionMatrix(); wake(); };
  const place = () => { const el = Math.max(-.1, Math.min(1.35, cam.el + tilt)), az = cam.az + spin; look.set(...cam.t); camera.position.set(look.x + Math.sin(az) * Math.cos(el) * cam.d, Math.max(.7, look.y + Math.sin(el) * cam.d), look.z + Math.cos(az) * Math.cos(el) * cam.d); camera.lookAt(look); };
  const go = (name, instant) => { if (!VIEWS[name]) return; view = name; const to = VIEWS[name], from = structuredClone(cam), s0 = spin, t0 = tilt; const step = u => { const e = ease(u); cam.t = to.t.map((v, i) => from.t[i] + (v - from.t[i]) * e); cam.az = from.az + (to.az - from.az) * e; cam.el = from.el + (to.el - from.el) * e; cam.d = from.d + (to.d - from.d) * e + Math.sin(Math.PI * e) * 3; spin = s0 * (1 - e); tilt = t0 * (1 - e); }; flight = null; if (instant || calm) step(1); else flight = { t: 0, d: 1.7, step }; wake(); };
  const turn = (dx, dy) => { spin -= dx * .006; tilt = Math.max(-.35, Math.min(.8, tilt + dy * .004)); flight = null; wake(); };

  // labels: world position -> screen
  const V = new THREE.Vector3();
  const anchor = { section: i => polar(R.pillars, sA(i), hS[i] + 2.05), globe: i => globePos(i).setY(1.95 + globeSize(data.globes[i]) * .62), bot: i => polar(R.towers, tA(i), hT[i] + .9), candle: i => cPos[i].clone().setY(cTop[i].h + .3), added: () => new THREE.Vector3(0, 7.7, 0), crown: () => new THREE.Vector3(0, CROWN_Y + 4.1, 0), wall: () => polar(R.wall, Math.PI * .72, 1.7), open: () => polar(14.2, .0, 1.1), globes: () => polar(R.globes, -.5, 3) };
  const project = (kind, i) => { V.copy(anchor[kind](i)).project(camera); return { x: (V.x + 1) / 2 * w, y: (1 - V.y) / 2 * h, z: V.z }; };
  const ray = new THREE.Raycaster(), pick = (x, y) => { ray.setFromCamera(new THREE.Vector2(x / w * 2 - 1, 1 - y / h * 2), camera); const f = ray.intersectObjects(hits, false).filter(o => o.object.userData.kind !== 'crown' || view === 'since'); if (f[0]) return f[0].object.userData;
    let best = null, near = 30; const seek = (kind, n) => { for (let i = 0; i < n; i++) { const q = project(kind, i), d = Math.hypot(q.x - x, q.y - y); if (q.z < 1 && d < near) { near = d; best = { kind, i }; } } }; // a finger is wider than a candle
    seek('candle', nC); seek('globe', nG); seek('section', nS); seek('bot', nT); return best; };
  let mark = null; const halo = points(1, 5, false); halo.geometry.attributes.position.setXYZ(0, 0, -50, 0); halo.material.color.set(0xffffff); halo.material.opacity = .7;
  const focus = (kind, i) => { mark = kind ? [kind, i] : null; const p = kind && ['section', 'globe', 'bot', 'candle'].includes(kind) ? anchor[kind](i) : null; halo.geometry.attributes.position.setXYZ(0, p?.x || 0, p ? p.y - (kind === 'candle' ? .2 : .6) : -50, p?.z || 0); halo.material.size = kind === 'candle' ? 2 : 5; halo.material.color.set(LIGHTS[current].flame); halo.geometry.attributes.position.needsUpdate = true; wake(); };

  let current = light, clock = 0, last = 0, on = true, raf = 0, dirty = true, slow = 0, skip = 0;
  const still = () => { data.globes.forEach((g, i) => put(G.globe, i, globePos(i).setY(1.95 + Math.sin(clock * .9 + i) * .06), globeSize(g), clock * .35 + i)); sat.forEach(([i, j, n], k) => { const a = clock * .7 + j / n * TAU, c = globePos(i); put(G.sat, k, c.add(new THREE.Vector3(Math.cos(a) * 1.08, Math.sin(a * 1.3) * .16, Math.sin(a) * 1.08)), 1, a); }); setAdded(clock); crown.rotation.y = clock * .035; };
  const tick = now => {
    raf = 0; if (!on) return; const dt = Math.min(.05, (now - last) / 1000 || .016), gap = now - last; last = now;
    if (!calm) clock += dt; for (const a of [...anims]) { a.t += dt; a.step(Math.min(1, a.t / a.d)); if (a.t >= a.d) anims.splice(anims.indexOf(a), 1); }
    if (flight) { flight.t += dt; const f = flight; f.step(Math.min(1, f.t / f.d)); if (f.t >= f.d) flight = null; }
    if (!calm || dirty) { still(); place(); renderer.render(scene, camera); onFrame?.(); dirty = false; }
    if (gap > 45 && gap < 400) slow++; else slow = Math.max(0, slow - 1); if (slow > 45 && dpr > 1) { dpr = Math.max(1, dpr - .5); slow = 0; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); }
    if (!calm || anims.length || flight) raf = requestAnimationFrame(tick);
  };
  const wake = () => { dirty = true; if (!raf && on) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const run = v => { on = v; if (v) wake(); };
  const dispose = () => { on = false; if (raf) cancelAnimationFrame(raf); raf = 0; scene.traverse(o => { o.geometry?.dispose(); }); for (const m of Object.values(M)) { m.map?.dispose(); m.dispose(); } glow.dispose(); env?.dispose(); renderer.dispose(); renderer.forceContextLoss(); };
  setLight(light);
  return { setWindow, setLight: n => { current = n; setLight(n); focus(); }, go, turn, resize, project, pick, focus, run, dispose, get mark() { return mark; }, get view() { return view; }, candle: i => cTop[i], stats: () => ({ ...renderer.info.render, dpr }) };
}

// World 1: a word taken apart. Each letter opens into the letters of its name (miluy), and each of those
// opens again (miluy demiluy). Parts move in stages and the opened part stays behind as a ghost shell,
// after the exploded-view skill (stages, x-ray shells, pinned labels).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GEM } from "../../../src/lib/gematriaCore.js";
import { WORDS, letter } from "./data.js";
import { he, ease, clamp, canvasSize, tags } from "./kit.js";

const LEVEL = [
  { side: "#0d1a38", face: "#16294f", ink: "#ffffff", size: 1, line: "#16294f" },
  { side: "#1d43b4", face: "#2b5be0", ink: "#ffffff", size: .8, line: "#2b5be0" },
  { side: "#c47d14", face: "#f4ae3c", ink: "#2a1a00", size: .6, line: "#a8660a" },
];
const textures = new Map();
function face(ch, level) {
  const key = `${level}${ch}`;
  if (!textures.has(key)) {
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const g = c.getContext("2d"), L = LEVEL[level];
    g.fillStyle = L.face; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 5; g.strokeRect(24, 24, 208, 208);
    g.fillStyle = L.ink; g.font = "700 168px Rubik, 'Noto Sans Hebrew', sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(ch, 128, 140);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    textures.set(key, t);
  }
  return textures.get(key);
}

// Where every part sits at each of the three depths.
function plan(word, tall) {
  const chars = [...word], n = chars.length, nodes = [], labels = [];
  const open = chars.map(c => { const name = [...letter(c)[0]]; return { name, subs: name.map(x => [...letter(x)[0]]) }; });
  const flat = i => new THREE.Vector3(((n - 1) / 2 - i) * 1.14, 0, 0);
  if (tall) {
    const rowH = 2.5, leaf = .66, gap = .3, y = i => ((n - 1) / 2 - i) * rowH;
    open.forEach(({ name, subs }, i) => {
      const widths = subs.map(s => s.length * leaf), total = widths.reduce((a, b) => a + b, 0) + gap * (name.length - 1);
      let right = total / 2;
      const root = { level: 0, ch: chars[i], at: [flat(i), new THREE.Vector3(0, y(i), -1.1), new THREE.Vector3(0, y(i), -1.6)], word: i };
      nodes.push(root);
      name.forEach((nl, k) => {
        const mid = right - widths[k] / 2;
        const kid = { level: 1, ch: nl, parent: root, word: i, at: [null, new THREE.Vector3(mid, y(i), .1), new THREE.Vector3(mid, y(i) + .34, -.5)] };
        nodes.push(kid);
        subs[k].forEach((s, j) => nodes.push({ level: 2, ch: s, parent: kid, word: i, at: [null, null, new THREE.Vector3(right - leaf / 2 - j * leaf, y(i) - .6, .25)] }));
        right -= widths[k] + gap;
      });
      labels.push({ i, at: [flat(i).clone().setY(-.95), new THREE.Vector3(0, y(i) + .9, .2), new THREE.Vector3(0, y(i) + 1.1, .2)] });
    });
  } else {
    const step = .92, pad = .85, widths = open.map(o => o.name.length * step), total = widths.reduce((a, b) => a + b, 0) + pad * (n - 1);
    let right = total / 2;
    open.forEach(({ name, subs }, i) => {
      const mid = right - widths[i] / 2;
      const root = { level: 0, ch: chars[i], at: [flat(i), new THREE.Vector3(mid, 1.35, -.5), new THREE.Vector3(mid, 2.3, -.8)], word: i };
      nodes.push(root);
      name.forEach((nl, k) => {
        const x = right - step / 2 - k * step;
        const kid = { level: 1, ch: nl, parent: root, word: i, at: [null, new THREE.Vector3(x, -.35, .2), new THREE.Vector3(x, .75, -.3)] };
        nodes.push(kid);
        subs[k].forEach((s, j) => nodes.push({ level: 2, ch: s, parent: kid, word: i, at: [null, null, new THREE.Vector3(x, -.45 - j * .72, .25)] }));
      });
      right -= widths[i] + pad;
      labels.push({ i, at: [flat(i).clone().setY(-.95), new THREE.Vector3(mid, 2.35, 0), new THREE.Vector3(mid, 3.25, 0)] });
    });
  }
  const boxes = [0, 1, 2].map(d => {
    const b = new THREE.Box3();
    for (const node of nodes) if (node.level <= d) b.expandByPoint(node.at[d].clone().addScalar(.65)).expandByPoint(node.at[d].clone().addScalar(-.65));
    for (const l of labels) b.expandByPoint(l.at[d].clone().add(new THREE.Vector3(0, .45, 0))).expandByPoint(l.at[d].clone().add(new THREE.Vector3(0, -.3, 0)));
    return b;
  });
  return { nodes, labels, boxes };
}

export function mountExplode(root, { reduced }) {
  root.innerHTML = `
    <div class="ex-head">
      <p class="big"><output class="ex-num"></output><span class="ex-what"></span></p>
      <div class="seg" role="group" aria-label="עומק הפירוק"><button type="button" data-d="0">המילה</button><button type="button" data-d="1">מילוי</button><button type="button" data-d="2">מילוי דמילוי</button></div>
      <label class="slide"><span>לפרק לאט</span><input type="range" class="ex-range" min="0" max="200" value="0"></label>
    </div>
    <div class="stage ex-stage"><canvas role="img"></canvas><div class="tags" aria-hidden="true"></div></div>
    <p class="caption ex-cap" aria-live="polite">נוגעים בקוביה כדי לשאול מי היא. גוררים את הפס כדי לראות את הפירוק קורה.</p>
    <ol class="ledger ex-ledger"></ol>`;
  const $ = s => root.querySelector(s), canvas = $("canvas"), stage = $(".stage");
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
  catch { stage.innerHTML = '<p class="caption">הדפדפן הזה לא מציג תלת־ממד. הפירוט למטה מלא.</p>'; }
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(22, 1, .5, 400), group = new THREE.Group();
  const geometry = new RoundedBoxGeometry(1, 1, .5, 3, .07);
  scene.add(group);
  if (renderer) {
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .55; pmrem.dispose();
    const sun = new THREE.DirectionalLight("#fff6e8", 1.9); sun.position.set(7, 11, 16); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, far: 80 }); sun.shadow.radius = 5;
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: .07 }));
    paper.position.z = -1.9; paper.receiveShadow = true;
    scene.add(sun, paper);
  }
  const lines = [null, LEVEL[1].line, LEVEL[2].line].map(color => {
    if (!color) return null;
    const l = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color, transparent: true, opacity: .55 }));
    l.frustumCulled = false; scene.add(l); return l;
  });
  const label = tags($(".tags"));
  let word, P, depth = 0, target = 0, raf = 0, picked = null, tall = false;

  function build() {
    for (const m of group.children) m.material.forEach(x => x.dispose());
    group.clear(); label.clear(); picked = null;
    tall = stage.clientWidth < 700;
    P = plan(word, tall);
    for (const node of P.nodes) {
      const L = LEVEL[node.level], make = map => new THREE.MeshPhysicalMaterial({ color: map ? "#ffffff" : L.side, map: map || null, roughness: .38, metalness: .05, clearcoat: .7, clearcoatRoughness: .25, transparent: true });
      const side = make(), front = make(face(node.ch, node.level));
      const mesh = new THREE.Mesh(geometry, [side, side, side, side, front, side]);
      mesh.userData = node; mesh.castShadow = true; node.mesh = mesh; group.add(mesh);
    }
    for (const l of P.labels) l.el = label.add("tag");
    const b = P.boxes[2], w = b.max.x - b.min.x, h = b.max.y - b.min.y;
    stage.style.height = `${Math.round(tall ? clamp(stage.clientWidth * h / w * 1.02, 440, 980) : clamp(stage.clientWidth * h / w * 1.05, 400, 620))}px`;
  }

  function at(node, d) {
    // a part is born inside its parent and travels out during its own stage
    const i = Math.min(1, Math.floor(d)), t = ease(d - i);
    const from = node.at[i] ?? node.parent.at[i] ?? node.parent.parent.at[i];
    const to = node.at[i + 1] ?? node.parent.at[i + 1];
    return from.clone().lerp(to, t);
  }

  function frame() {
    raf = 0;
    depth += (target - depth) * (reduced ? 1 : .14);
    if (Math.abs(target - depth) < .004) depth = target;
    draw();
    if (depth !== target) raf = requestAnimationFrame(frame);
  }
  const go = () => { if (!raf) raf = requestAnimationFrame(frame); };

  function draw() {
    const pts = [[], [], []];
    for (const node of P.nodes) {
      const born = node.level ? clamp(depth - (node.level - 1), 0, 1) : 1;
      const opened = node.level < 2 ? clamp(depth - node.level, 0, 1) : 0;
      const p = at(node, depth), m = node.mesh, hot = picked === node;
      m.visible = born > .001 && !(tall && !node.level && depth > 1.98);
      m.position.copy(p);
      m.scale.setScalar(LEVEL[node.level].size * (node.level ? .3 + .7 * ease(born) : 1) * (hot ? 1.18 : 1));
      // on a narrow screen the first ghost steps aside at the second depth, so two shells never sit on each other
      const alpha = Math.min(node.level ? born * 2.5 : 1, 1) * (1 - .8 * ease(opened)) * (tall && !node.level ? 1 - ease(depth - 1) : 1);
      m.material.forEach(x => { x.opacity = alpha; x.depthWrite = alpha > .6; });
      m.castShadow = alpha > .5;
      m.rotation.y = node.level ? (1 - ease(born)) * Math.PI : 0;
      if (node.level && born > .001) pts[node.level].push(at(node.parent, depth), p.clone());
    }
    for (const d of [1, 2]) { lines[d].geometry.setFromPoints(pts[d]); lines[d].visible = pts[d].length > 0; }

    const i = Math.min(1, Math.floor(depth)), t = ease(depth - i);
    const lo = P.boxes[i].min.clone().lerp(P.boxes[i + 1].min, t), hi = P.boxes[i].max.clone().lerp(P.boxes[i + 1].max, t);
    const mid = lo.clone().add(hi).multiplyScalar(.5), w = hi.x - lo.x, h = hi.y - lo.y;
    const [W, H] = canvasSize(renderer, stage, camera);
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(h / 2 / half, w / 2 / (half * camera.aspect), 9) * 1.06 + 1;
    camera.position.set(mid.x + dist * .12, mid.y + dist * .1, dist); camera.lookAt(mid.x, mid.y, 0);
    renderer?.render(scene, camera);

    const near = Math.round(depth), D = WORDS[word];
    for (const l of P.labels) {
      const ch = [...word][l.i], [name, miluy, demiluy] = letter(ch);
      const pos = l.at[i].clone().lerp(l.at[i + 1], t);
      const text = near === 0 ? `${GEM[ch]}` : near === 1 ? `${name} ${he(miluy)}` : `${name} ${he(demiluy)}`;
      if (l.el.textContent !== text) l.el.textContent = text;
      label.place(l.el, pos, camera, W, H);
    }
    $(".ex-num").textContent = he([D.ragil, D.miluy, D.demiluy][near]);
    $(".ex-what").textContent = ["רגיל", "מילוי", "מילוי דמילוי"][near];
    canvas.setAttribute("aria-label", `${word}: ${$(".ex-what").textContent} ${$(".ex-num").textContent}`);
    root.querySelectorAll(".seg button").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.d === near)));
    ledger(near);
  }

  let shown = "";
  function ledger(near) {
    const key = `${word}${near}`; if (key === shown) return; shown = key;
    $(".ex-ledger").innerHTML = [...word].map(ch => {
      const [name, miluy, demiluy] = letter(ch);
      const parts = [...name].map(x => near < 2 ? `<span class="chip c1">${x} <b>${GEM[x]}</b></span>` : `<span class="chip c2">${letter(x)[0]} <b>${he(letter(x)[1])}</b></span>`);
      const body = near === 0 ? `<b class="sum">${GEM[ch]}</b>` : `<span class="chips">${parts.join("")}</span><b class="sum">= ${he(near === 1 ? miluy : demiluy)}</b>`;
      return `<li><span class="chip c0">${ch}</span>${body}</li>`;
    }).join("");
  }

  const set = d => { target = d; $(".ex-range").value = Math.round(d * 100); go(); };
  root.querySelectorAll(".seg button").forEach(b => b.addEventListener("click", () => set(+b.dataset.d)));
  $(".ex-range").addEventListener("input", e => { target = e.target.value / 100; depth = target; go(); });
  const ray = new THREE.Raycaster();
  canvas.addEventListener("click", e => {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), camera);
    const hit = ray.intersectObjects(group.children).find(h => h.object.visible && h.object.material[0].opacity > .5) ?? ray.intersectObjects(group.children).find(h => h.object.visible);
    picked = hit?.object.userData ?? null;
    if (picked) {
      const p = picked.parent;
      $(".ex-cap").textContent = !p ? `${picked.ch} שווה ${GEM[picked.ch]}, ובמילוי ${letter(picked.ch)[0]} = ${he(letter(picked.ch)[1])}.`
        : picked.level === 1 ? `${picked.ch} = ${GEM[picked.ch]}, אחת מאותיות ״${letter(p.ch)[0]}״ (המילוי של ${p.ch}).`
        : `${picked.ch} = ${GEM[picked.ch]}, מתוך ״${letter(p.ch)[0]}״, שנולדה מתוך ״${letter(p.parent.ch)[0]}״.`;
    }
    go();
  });
  let width = 0;
  const resize = new ResizeObserver(() => { if (!word || stage.clientWidth === width || !stage.clientWidth) return; width = stage.clientWidth; build(); go(); });
  resize.observe(stage);

  return {
    setWord(w) { word = w; shown = ""; depth = 0; width = stage.clientWidth; build(); set(reduced ? 1 : 0); draw(); if (!reduced) setTimeout(() => word === w && set(1), 900); },
    dispose() { resize.disconnect(); cancelAnimationFrame(raf); renderer?.dispose(); renderer?.forceContextLoss(); geometry.dispose(); word = null; },
  };
}

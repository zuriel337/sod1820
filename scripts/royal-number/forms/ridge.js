// World 2: misratar as a mountain ridge. Every letter is a summit exactly as high as its value, so the
// hidden value is what a walker climbs and descends between them. At the end the climbs are collected
// into one tower. Built after the threejs-scene skill: low sun, long shadows, fog, one camera that frames.
import * as THREE from "three";
import { GEM } from "../../../src/lib/gematriaCore.js";
import { WORDS } from "./data.js";
import { he, ease, clamp, canvasSize, tags } from "./kit.js";

const FLAT = 2.6, SLOPE = 1.7, TALL = 8, DEPTH = 4.6;
const UP = "#ffc85a", DOWN = "#6fd6ff";
const noise = (x, z) => Math.sin(x * 1.9 + z * 1.3) * .55 + Math.sin(x * 3.7 - z * 2.9) * .3 + Math.sin(x * 6.1 + z * 4.7) * .15;

export function mountRidge(root, { reduced }) {
  root.innerHTML = `
    <div class="ri-head">
      <p class="big"><output class="ri-num">0</output><span class="ri-what">מסתתר</span></p>
      <button type="button" class="act ri-play">לצאת לדרך</button>
      <label class="slide"><span>ללכת בעצמך</span><input type="range" class="ri-range" min="0" max="1250" value="0"></label>
    </div>
    <div class="stage ri-stage"><canvas role="img"></canvas><div class="tags" aria-hidden="true"></div></div>
    <p class="caption ri-cap" aria-live="polite"></p>
    <ol class="ledger ri-ledger"></ol>`;
  const $ = s => root.querySelector(s), canvas = $("canvas"), stage = $(".stage");
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
  catch { stage.innerHTML = '<p class="caption">הדפדפן הזה לא מציג תלת־ממד. הפירוט למטה מלא.</p>'; }
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 1, 900);
  scene.fog = new THREE.Fog("#c9728a", 60, 190);
  const hemi = new THREE.HemisphereLight("#c3c8ff", "#6a3a48", 2.1);
  const sun = new THREE.DirectionalLight("#ffc184", 3.2); sun.position.set(-18, 20, 22); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 34, bottom: -12, far: 110 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .04;
  scene.add(hemi, sun);
  if (renderer) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; }
  const walker = new THREE.Mesh(new THREE.SphereGeometry(.34, 20, 14), new THREE.MeshBasicMaterial({ color: "#fff4cf", fog: false }));
  const lamp = new THREE.PointLight("#ffd58a", 26, 14, 1.8); walker.add(lamp); lamp.position.y = .4;
  const world = new THREE.Group(); scene.add(world, walker);
  const label = tags($(".tags"));
  let word, D, letters, xs, hs, rods = [], peaks = [], steps = [], towerX, scale, t = 0, playing = 0, raf = 0;

  // the ground under a point: exact summits and straight slopes on the crest, rough rock away from it
  function crest(x) {
    const last = xs.length - 1;
    if (x >= xs[0] - FLAT / 2) return x <= xs[0] + FLAT / 2 ? hs[0] : hs[0] * clamp(1 - (x - xs[0] - FLAT / 2) / 3.2, 0, 1);
    if (x <= xs[last] + FLAT / 2) return x >= xs[last] - FLAT / 2 ? hs[last] : hs[last] * clamp(1 - (xs[last] - FLAT / 2 - x) / 3.2, 0, 1);
    for (let i = 0; i < last; i++) {
      const a = xs[i] - FLAT / 2, b = xs[i + 1] + FLAT / 2;
      if (x <= xs[i] + FLAT / 2 && x >= a) return hs[i];
      if (x < a && x > b) return hs[i] + (hs[i + 1] - hs[i]) * ((a - x) / (a - b));
    }
    return hs[last];
  }

  function mountain() {
    const left = xs.at(-1) - 8, right = xs[0] + 8, nx = 260, nz = 34;
    const g = new THREE.PlaneGeometry(right - left, DEPTH * 2, nx, nz); g.rotateX(-Math.PI / 2); g.translate((left + right) / 2, 0, 0);
    const p = g.attributes.position, colors = [], c = new THREE.Color();
    const rock = new THREE.Color("#8a4a6b"), ochre = new THREE.Color("#e08456"), snow = new THREE.Color("#fff0dd"), moss = new THREE.Color("#5b4a78");
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), z = p.getZ(k), away = clamp((Math.abs(z) - .55) / (DEPTH - .55), 0, 1);
      const y = Math.max(0, crest(x) * Math.pow(1 - away, 1.35) + (away > 0 ? noise(x, z) * Math.min(.08 + crest(x) * .22, .7) * Math.sin(away * Math.PI) : 0));
      p.setY(k, y);
      const h = y / TALL;
      c.copy(moss).lerp(rock, clamp(h * 4, 0, 1)).lerp(ochre, clamp((h - .25) * 2.4, 0, 1)).lerp(snow, clamp((h - .78 + noise(x * 2, z * 2) * .05) * 6, 0, 1));
      colors.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    const flat = g.toNonIndexed(); g.dispose(); flat.computeVertexNormals();
    const m = new THREE.Mesh(flat, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true }));
    m.castShadow = m.receiveShadow = true; return m;
  }

  function build() {
    world.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); });
    world.clear(); label.clear(); rods = []; peaks = []; steps = [];
    letters = [...word]; D = WORDS[word];
    const max = Math.max(...letters.map(c => GEM[c]));
    scale = TALL / max;
    xs = letters.map((_, i) => ((letters.length - 1) / 2 - i) * (FLAT + SLOPE));
    hs = letters.map(c => GEM[c] * scale);
    towerX = xs.at(-1) - 6.5;
    world.add(mountain());
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ color: "#5a3c68", roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -.02; ground.receiveShadow = true; world.add(ground);
    // the road itself, so that even a summit of 8 is read beside one of 300
    const road = new THREE.CurvePath(), on = (i, side) => new THREE.Vector3(xs[i] + side * FLAT / 2, hs[i] + .12, 0);
    letters.forEach((_, i) => { road.add(new THREE.LineCurve3(on(i, 1), on(i, -1))); if (i + 1 < letters.length) road.add(new THREE.LineCurve3(on(i, -1), on(i + 1, 1))); });
    world.add(new THREE.Mesh(new THREE.TubeGeometry(road, 90 * letters.length, .085, 6), new THREE.MeshBasicMaterial({ color: "#ffe9b0", fog: false })));
    // far ranges, only silhouettes in the haze
    [[-42, "#7b4a7c", 7], [-70, "#a15f85", 11]].forEach(([z, color, tall], layer) => {
      const shape = new THREE.Shape(); shape.moveTo(-160, 0);
      for (let x = -160; x <= 160; x += 6) shape.lineTo(x, tall * (.45 + .55 * Math.abs(noise(x * .045 + layer * 3, layer * 2))));
      shape.lineTo(160, 0);
      const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color }));
      m.position.z = z; world.add(m);
    });
    for (let i = 0; i + 1 < letters.length; i++) {
      const diff = D.steps[i], up = GEM[letters[i + 1]] >= GEM[letters[i]];
      const rod = new THREE.Mesh(new THREE.BoxGeometry(.5, 1, .5), new THREE.MeshStandardMaterial({ color: up ? UP : DOWN, emissive: up ? UP : DOWN, emissiveIntensity: .55, roughness: .4 }));
      const x = (xs[i] + xs[i + 1]) / 2, bottom = Math.min(hs[i], hs[i + 1]), height = Math.max(diff * scale, .06);
      rod.castShadow = true; world.add(rod);
      rods.push(rod);
      const el = label.add(`tag step ${up ? "up" : "down"}`); el.textContent = `${up ? "עולים" : "יורדים"} ${he(diff)}`;
      steps.push({ x, bottom, height, up, el, diff });
    }
    letters.forEach((c, i) => { const el = label.add("tag peak"); el.innerHTML = `<b>${c}</b> ${he(GEM[c])}`; peaks.push({ el, at: new THREE.Vector3(xs[i], hs[i] + 1.5, 0) }); });
    peaks.push({ el: label.add("tag total"), at: null });
    stage.style.height = stage.clientWidth < 700 ? "440px" : "580px";
  }

  // walk positions: stand on each summit, cross to the next one
  function stand(u) {
    const n = steps.length, k = Math.min(n - 1, Math.floor(u * n)), f = u >= 1 ? 1 : u * n - k;
    const x = xs[k] + (xs[k + 1] - xs[k]) * ease(f);
    return { k, f, pos: new THREE.Vector3(x, crest(x) + .42, 0) };
  }

  function draw() {
    const walk = clamp(t, 0, 1), gather = ease((t - 1) / .25);
    const { k, f, pos } = stand(walk);
    walker.position.copy(pos);
    let done = 0, stacked = 0;
    steps.forEach((s, i) => {
      const grown = i < k ? 1 : i === k ? ease((f - .15) / .7) : 0;
      if (grown >= 1) done += s.diff;
      const rod = rods[i], from = new THREE.Vector3(s.x, s.bottom + (s.up ? s.height * grown / 2 : s.height - s.height * grown / 2), 1.25);
      const to = new THREE.Vector3(towerX, stacked + s.height / 2, 1.25);
      const g = ease(clamp(gather * 1.35 - i * .35 / steps.length, 0, 1));
      rod.visible = grown > 0;
      rod.scale.set(1 + g * 1.6, Math.max(.001, s.height * (gather > 0 ? 1 : grown)), 1 + g * 1.6);
      rod.position.copy(from).lerp(to, g); rod.position.y += Math.sin(g * Math.PI) * 3;
      stacked += s.height;
      s.labelAt = from.clone().setY(s.bottom + s.height / 2).lerp(to, g);
      s.shown = grown > .6 && (gather === 0 || gather === 1);
    });
    const complete = t >= 1;
    if (complete) done = D.misratar;

    // the camera frames the ridge, then steps back to take in the tower
    const [W, H] = canvasSize(renderer, stage, camera);
    const tower = gather * stacked, lo = Math.min(xs.at(-1) - 2.2, gather ? towerX - 2.5 * gather : 1e9), hi = xs[0] + 2.2;
    const top = Math.max(TALL + 2.4, tower + 1.8), w = hi - lo, h = top + 1.2;
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), narrow = W < 700;
    const dist = Math.max(h / 2 / half, w / 2 / (half * camera.aspect)) * 1.04 + DEPTH;
    const mid = new THREE.Vector3((lo + hi) / 2, h / 2 - .5, 0);
    camera.position.set(mid.x + dist * .1, mid.y + dist * (narrow ? .2 : .16), dist); camera.lookAt(mid);
    scene.fog.near = dist + 25; scene.fog.far = dist + 170;
    renderer?.render(scene, camera);

    // on a narrow screen the step labels keep only the sign and number, so they do not collide
    steps.forEach((s, i) => {
      s.el.textContent = narrow ? `${s.up ? "▲" : "▼"} ${he(s.diff)}` : `${s.up ? "עולים" : "יורדים"} ${he(s.diff)}`;
      s.el.hidden = !s.shown || (narrow && gather === 1);
      if (!s.el.hidden) label.place(s.el, s.labelAt.clone().add(new THREE.Vector3(gather ? 0 : 0, narrow && i % 2 ? -.9 : 0, .6)), camera, W, H);
    });
    peaks.slice(0, -1).forEach(p => label.place(p.el, p.at, camera, W, H));
    const total = peaks.at(-1).el;
    total.hidden = gather < 1; total.textContent = `${he(D.misratar)} בגובה אחד`;
    if (!total.hidden) label.place(total, new THREE.Vector3(towerX, stacked + 1.7, 1.25), camera, W, H);

    $(".ri-num").textContent = he(done);
    canvas.setAttribute("aria-label", `${word}: הר שפסגותיו ${letters.map(c => `${c} ${GEM[c]}`).join(", ")}. מסתתר ${D.misratar}`);
    const text = t === 0 ? "כל פסגה בגובה הערך של האות. לוחצים ״לצאת לדרך״ וסופרים כמה עולים ויורדים."
      : t < 1 ? `בין ${letters[k]} ל־${letters[k + 1]}. עד עכשיו ${he(done)}.`
      : gather < 1 ? "אוספים את כל העליות והירידות זו על זו."
      : `כל מה שהלכנו בגובה: ${D.steps.map(he).join(" + ")} = ${he(D.misratar)}. זה המסתתר של ${word}.`;
    if ($(".ri-cap").textContent !== text) $(".ri-cap").textContent = text;
    $(".ri-ledger").querySelectorAll("li").forEach((li, i) => li.classList.toggle("done", complete || i < k || (i === k && f > .85)));
  }

  function loop(now) {
    raf = 0;
    if (!playing) return;
    t = Math.min(1.25, (now - playing) / (1600 * steps.length + 1800) * 1.25);
    $(".ri-range").value = Math.round(t * 1000);
    draw();
    if (t < 1.25) raf = requestAnimationFrame(loop); else { playing = 0; $(".ri-play").textContent = "שוב מההתחלה"; }
  }
  $(".ri-play").addEventListener("click", () => {
    cancelAnimationFrame(raf);
    if (reduced) { t = t >= 1.25 ? 0 : 1.25; $(".ri-range").value = t * 1000; draw(); return; }
    playing = performance.now(); raf = requestAnimationFrame(loop);
  });
  $(".ri-range").addEventListener("input", e => { playing = 0; cancelAnimationFrame(raf); t = e.target.value / 1000; draw(); });
  let width = 0;
  const resize = new ResizeObserver(() => { if (!word || stage.clientWidth === width || !stage.clientWidth) return; width = stage.clientWidth; build(); draw(); });
  resize.observe(stage);

  return {
    setWord(w) {
      word = w; playing = 0; cancelAnimationFrame(raf); t = 0; width = stage.clientWidth;
      $(".ri-range").value = 0; $(".ri-play").textContent = "לצאת לדרך";
      build();
      $(".ri-ledger").innerHTML = D.steps.map((d, i) => `<li><span class="chip">${letters[i]} <b>${GEM[letters[i]]}</b></span><span class="to">אל</span><span class="chip">${letters[i + 1]} <b>${GEM[letters[i + 1]]}</b></span><b class="sum ${GEM[letters[i + 1]] >= GEM[letters[i]] ? "up" : "down"}">${he(d)}</b></li>`).join("");
      draw();
    },
    dispose() { playing = 0; cancelAnimationFrame(raf); resize.disconnect(); world.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); renderer?.dispose(); renderer?.forceContextLoss(); word = null; },
  };
}

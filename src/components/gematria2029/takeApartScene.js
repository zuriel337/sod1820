// The bench of a take-apart: draws a plan (src/lib/spatial/takeApartPlan.js), moves its parts between the
// beats, frames them, pins the labels and answers taps. Imported only by TakeApart2029.jsx, which is lazy.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { stateAt } from "../../lib/spatial/takeApartPlan.js";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = t => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

// The colours of the parts come from the palette in effect (Day, Parchment, Night): no palette of its own.
const ROLES = { letter: ["--s29-hero", "#2454B8"], sapphire: ["--s29-accent", "#315DD5"], gold: ["--s29-brand-gold", "#B8872A"], value: ["--s29-brand-gold", "#B8872A"], teal: ["--s29-discovery-text", "#086C70"] };
function palette(host) {
  const probe = document.createElement("span"), pen = document.createElement("canvas").getContext("2d");
  probe.style.display = "none"; host.appendChild(probe);
  const out = {};
  for (const [role, [name, fallback]] of Object.entries(ROLES)) {
    probe.style.color = fallback; probe.style.color = `var(${name}, ${fallback})`;
    pen.fillStyle = getComputedStyle(probe).color || fallback;
    const fill = pen.fillStyle.startsWith("#") ? pen.fillStyle : fallback;
    const [r, g, b] = [1, 3, 5].map(i => parseInt(fill.slice(i, i + 2), 16));
    out[role] = { fill, ink: (.299 * r + .587 * g + .114 * b) > 150 ? "#17132E" : "#FFFFFF" };
  }
  probe.remove();
  return out;
}

export function createTakeApartScene(stage, { reduced, onBeat, onPick, onComponent, onLost }) {
  const canvas = stage.querySelector("canvas"), tagHost = stage.querySelector("[data-take-apart-tags]");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(22, 1, .5, 900), group = new THREE.Group();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), .04).texture; pmrem.dispose();
  scene.environment = environment; scene.environmentIntensity = .55;
  const sun = new THREE.DirectionalLight("#fff4e0", 1.9); sun.position.set(7, 11, 18); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 30, bottom: -30, far: 110 }); sun.shadow.radius = 5;
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.ShadowMaterial({ opacity: .12 }));
  paper.position.z = -1.9; paper.receiveShadow = true;
  scene.add(group, sun, paper);
  const shapes = { cube: new RoundedBoxGeometry(1, 1, .5, 3, .07), bar: new THREE.BoxGeometry(1, 1, 1), slab: new RoundedBoxGeometry(3.1, 1.34, .34, 3, .12) };
  const half = { cube: [.5, .5], bar: [.5, .5], slab: [1.55, .67] };
  const textures = new Map();
  let colors = palette(stage), plan = null, boxes = [], depth = 0, target = 0, raf = 0, shown = -1, picked = null, width = 0, alive = true;

  function face(glyph, look) {
    const key = look + glyph;
    if (!textures.has(key)) {
      const c = document.createElement("canvas"); c.width = c.height = 256;
      const g = c.getContext("2d");
      g.fillStyle = colors[look].fill; g.fillRect(0, 0, 256, 256);
      g.strokeStyle = colors[look].ink; g.globalAlpha = .3; g.lineWidth = 6; g.strokeRect(22, 22, 212, 212); g.globalAlpha = 1;
      g.fillStyle = colors[look].ink; g.font = "700 170px Rubik, 'Noto Sans Hebrew', sans-serif";
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(glyph, 128, 142);
      const texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4;
      textures.set(key, texture);
    }
    return textures.get(key);
  }

  function clear() {
    for (const mesh of group.children) [].concat(mesh.material).forEach(m => m.dispose());
    group.clear(); tagHost.textContent = ""; picked = null;
  }

  function measure() {
    const v = new THREE.Vector3();
    boxes = plan.beats.map((_, k) => {
      const box = new THREE.Box3();
      for (const part of plan.parts) {
        const s = stateAt(part.keys, k); if (s.a < .05) continue;
        const [hx, hy] = half[part.shape ?? "cube"];
        box.expandByPoint(v.set(s.p[0] - hx * s.s[0], s.p[1] - hy * s.s[1], 0)); box.expandByPoint(v.set(s.p[0] + hx * s.s[0], s.p[1] + hy * s.s[1], 0));
      }
      for (const tag of plan.tags) {
        const at = tag.at(k); if (!at) continue;
        box.expandByPoint(v.set(at.p[0] - .9, at.p[1] - .4, 0)); box.expandByPoint(v.set(at.p[0] + .9, at.p[1] + .4, 0));
      }
      return box;
    });
  }

  function load(next, keep = 0) {
    clear(); plan = next; colors = palette(stage); textures.forEach(t => t.dispose()); textures.clear(); shown = -1;
    for (const part of plan.parts) {
      const shape = part.shape ?? "cube";
      const make = map => new THREE.MeshPhysicalMaterial({ color: map ? "#ffffff" : colors[part.look].fill, map: map || null, roughness: .38, metalness: .06, clearcoat: .7, clearcoatRoughness: .25, transparent: true });
      const body = make(), front = part.glyph ? make(face(part.glyph, part.look)) : null;
      const mesh = new THREE.Mesh(shapes[shape], front ? [body, body, body, body, front, body] : body);
      mesh.userData.part = part; part.mesh = mesh; group.add(mesh);
    }
    for (const tag of plan.tags) {
      const el = document.createElement(tag.component != null ? "button" : "span");
      el.className = `sod29-take-apart__tag ${tag.cls ?? ""}`; el.dir = "rtl";
      if (tag.component != null) { el.type = "button"; el.addEventListener("click", () => onComponent(tag.component)); }
      tag.el = el; tag.html = null; tagHost.appendChild(el);
    }
    measure();
    size();
    target = depth = clamp(keep, 0, plan.beats.length - 1);
    draw();
  }

  // The stage keeps one height for a whole plan, so nothing below it moves while the parts do.
  function size() {
    width = stage.clientWidth;
    const ratio = Math.max(...boxes.map(b => (b.max.y - b.min.y) / Math.max(b.max.x - b.min.x, 1)));
    const low = width < 640 ? 380 : 420, high = width < 640 ? 760 : 620;
    stage.style.height = `${Math.round(clamp(width * ratio * 1.05, low, high))}px`;
  }

  function draw() {
    if (!plan || !alive) return;
    const last = plan.beats.length - 1, i = clamp(Math.floor(depth), 0, Math.max(last - 1, 0)), j = Math.min(i + 1, last), f = clamp(depth - i, 0, 1);
    for (const part of plan.parts) {
      const a = stateAt(part.keys, i), b = stateAt(part.keys, j);
      const stagger = part.order != null ? 1 : 0, t = ease(clamp(f * (1 + stagger) - (part.order ?? 0) * stagger, 0, 1));
      const mix = (x, y) => x + (y - x) * t, mesh = part.mesh, alpha = mix(a.a, b.a), lift = picked === part ? 1.15 : 1;
      mesh.visible = alpha > .012;
      mesh.position.set(mix(a.p[0], b.p[0]), mix(a.p[1], b.p[1]), mix(a.p[2], b.p[2]));
      mesh.scale.set(mix(a.s[0], b.s[0]) * lift, mix(a.s[1], b.s[1]) * (part.shape === "bar" ? 1 : lift), mix(a.s[2], b.s[2]) * lift);
      mesh.rotation.y = mix(a.ry, b.ry);
      [].concat(mesh.material).forEach(m => { m.opacity = alpha; m.depthWrite = alpha > .6; });
      mesh.castShadow = alpha > .5;
    }
    const t = ease(f), lo = boxes[i].min.clone().lerp(boxes[j].min, t), hi = boxes[i].max.clone().lerp(boxes[j].max, t);
    const mid = lo.clone().add(hi).multiplyScalar(.5), w = hi.x - lo.x, h = hi.y - lo.y;
    const W = Math.max(1, stage.clientWidth), H = Math.max(1, stage.clientHeight);
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(h / 2 / tan, w / 2 / (tan * camera.aspect), 11) * 1.07 + 1;
    camera.position.set(mid.x + dist * .11, mid.y + dist * .09, dist); camera.lookAt(mid.x, mid.y, 0);
    renderer.render(scene, camera);

    const near = Math.round(depth), v = new THREE.Vector3();
    for (const tag of plan.tags) {
      const now = tag.at(near);
      tag.el.hidden = !now || Math.abs(depth - near) > .35;
      if (tag.el.hidden) continue;
      const html = now.name ? `${now.name}\n${now.text}` : now.text;
      if (tag.html !== html) {
        tag.html = html; tag.el.textContent = "";
        if (now.name) { const small = document.createElement("small"); small.textContent = now.name; const b = document.createElement("b"); b.textContent = now.text; tag.el.append(small, b); }
        else tag.el.textContent = now.text;
      }
      v.set(...now.p).project(camera);
      const ew = tag.el.offsetWidth, eh = tag.el.offsetHeight;
      tag.el.style.transform = `translate(${Math.round(clamp((v.x + 1) / 2 * W - ew / 2, 2, W - ew - 2))}px,${Math.round(clamp((1 - v.y) / 2 * H - eh / 2, 2, H - eh - 2))}px)`;
    }
    if (near !== shown) { shown = near; onBeat(near); }
  }

  function frame() {
    raf = 0;
    const gap = target - depth, far = Math.abs(gap);
    depth = reduced || far < .006 ? target : depth + Math.sign(gap) * Math.min(far, Math.max(far * .085, .012));
    draw();
    if (depth !== target) raf = requestAnimationFrame(frame);
  }
  const go = () => { if (!raf && alive) raf = requestAnimationFrame(frame); };

  const ray = new THREE.Raycaster();
  const tap = event => {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((event.clientX - r.left) / r.width * 2 - 1, -(event.clientY - r.top) / r.height * 2 + 1), camera);
    const hit = ray.intersectObjects(group.children).find(h => h.object.visible && h.object.material && [].concat(h.object.material)[0].opacity > .4);
    picked = hit?.object.userData.part ?? null;
    if (picked) { if (picked.component != null) onComponent(picked.component); else onPick(picked.info); }
    draw();
  };
  const lost = event => { event.preventDefault(); onLost(); };
  canvas.addEventListener("click", tap);
  canvas.addEventListener("webglcontextlost", lost);
  const resize = new ResizeObserver(() => { if (plan && stage.clientWidth !== width) { size(); draw(); } });
  resize.observe(stage);

  return {
    load,
    // Attribute changes on the page are frequent; the parts are repainted only when the colours really changed.
    repaint() { if (plan && JSON.stringify(palette(stage)) !== JSON.stringify(colors)) load(plan, target); },
    to(beat) { target = clamp(beat, 0, plan.beats.length - 1); go(); },
    scrub(value) { target = depth = clamp(value, 0, plan.beats.length - 1); draw(); },
    get depth() { return depth; },
    dispose() {
      alive = false; if (raf) cancelAnimationFrame(raf);
      resize.disconnect(); canvas.removeEventListener("click", tap); canvas.removeEventListener("webglcontextlost", lost);
      clear(); textures.forEach(t => t.dispose()); environment.dispose();
      Object.values(shapes).forEach(g => g.dispose()); paper.geometry.dispose(); paper.material.dispose();
      renderer.dispose(); renderer.forceContextLoss();
    },
  };
}

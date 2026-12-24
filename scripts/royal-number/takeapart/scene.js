// One drafting bench for every take-apart: it builds the parts of a plan, moves them between the plan's
// steps in stages, frames them, pins the labels and answers taps. After the exploded-view skill.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { canvasSize, clamp, ease, tags as tagLayer } from "../forms/kit.js";

const LOOKS = {
  navy: ["#0d1a38", "#16294f", "#ffffff"], blue: ["#1d43b4", "#2b5be0", "#ffffff"], amber: ["#c47d14", "#f4ae3c", "#2a1a00"],
  teal: ["#0b6a70", "#10848c", "#ffffff"], rose: ["#9c2355", "#c22f6b", "#ffffff"],
};
const textures = new Map();
function face(ch, look) {
  const key = look + ch;
  if (!textures.has(key)) {
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const g = c.getContext("2d"), [, fill, ink] = LOOKS[look];
    g.fillStyle = fill; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 5; g.strokeRect(24, 24, 208, 208);
    g.fillStyle = ink; g.font = "700 168px Rubik, 'Noto Sans Hebrew', sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(ch, 128, 140);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    textures.set(key, t);
  }
  return textures.get(key);
}

export function createScene(stage, { reduced, onTap, onOpen, onStep }) {
  const canvas = stage.querySelector("canvas");
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
  catch { stage.innerHTML = '<p class="caption">הדפדפן הזה לא מציג תלת־ממד. הפירוט למטה מלא.</p>'; }
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(22, 1, .5, 600), group = new THREE.Group();
  const shapes = { cube: new RoundedBoxGeometry(1, 1, .5, 3, .07), bar: new THREE.BoxGeometry(1, 1, 1), slab: new RoundedBoxGeometry(2.6, 1.12, .34, 3, .1) };
  const half = { cube: [.5, .5], bar: [.5, .5], slab: [1.3, .56] };
  const links = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: "#2b5be0", transparent: true, opacity: .4 }));
  links.frustumCulled = false; scene.add(group, links);
  if (renderer) {
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .55; pmrem.dispose();
    const sun = new THREE.DirectionalLight("#fff6e8", 1.9); sun.position.set(7, 11, 16); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 26, bottom: -26, far: 90 }); sun.shadow.radius = 5;
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.ShadowMaterial({ opacity: .07 }));
    paper.position.z = -1.9; paper.receiveShadow = true;
    scene.add(sun, paper);
  }
  const layer = tagLayer(stage.querySelector(".tags"));
  let P, steps = 1, depth = 0, target = 0, raf = 0, picked = null, boxes = [];

  function measure() {
    boxes = Array.from({ length: steps }, (_, k) => {
      const b = new THREE.Box3(), v = new THREE.Vector3();
      for (const part of P.parts) {
        const s = part.keys[k]; if (s.a < .05) continue;
        const [hx, hy] = half[part.shape ?? "cube"];
        b.expandByPoint(v.set(s.p[0] - hx * s.s[0], s.p[1] - hy * s.s[1], 0)); b.expandByPoint(v.set(s.p[0] + hx * s.s[0], s.p[1] + hy * s.s[1], 0));
      }
      for (const t of P.tags) {
        if (t.text(k) == null) continue;
        const [x, y] = t.keys[k];
        b.expandByPoint(v.set(x - .75, y - .35, 0)); b.expandByPoint(v.set(x + .75, y + .35, 0));
      }
      return b;
    });
  }

  function load(plan, word, keep = 0) {
    for (const m of group.children) [].concat(m.material).forEach(x => x.dispose());
    group.clear(); layer.clear(); picked = null;
    const tall = stage.clientWidth < 700;
    P = plan.plan(word, tall); steps = plan.steps.length;
    for (const part of P.parts) {
      const shape = part.shape ?? "cube", [side] = LOOKS[part.look];
      const make = map => new THREE.MeshPhysicalMaterial({ color: map ? "#ffffff" : side, map: map || null, roughness: .38, metalness: .05, clearcoat: .7, clearcoatRoughness: .25, transparent: true });
      const body = make(), front = part.glyph ? make(face(part.glyph, part.look)) : null;
      const mesh = new THREE.Mesh(shapes[shape], front ? [body, body, body, body, front, body] : body);
      mesh.userData = part; part.mesh = mesh; group.add(mesh);
    }
    for (const t of P.tags) {
      t.el = layer.add(`tag ${t.cls ?? ""}`, t.target ? "button" : "span");
      if (t.target) t.el.addEventListener("click", () => onOpen(t.target));
    }
    measure();
    const ratio = Math.max(...boxes.map(b => (b.max.y - b.min.y) / Math.max(b.max.x - b.min.x, 1)));
    const w = stage.clientWidth;
    stage.style.height = `${Math.round(tall ? clamp(w * ratio * 1.05, 440, 900) : clamp(w * ratio * 1.05, 460, 660))}px`;
    target = depth = Math.min(keep, steps - 1);
    draw();
  }

  const state = (part, d) => {
    const i = clamp(Math.floor(d), 0, Math.max(steps - 2, 0)), a = part.keys[i], b = part.keys[Math.min(i + 1, steps - 1)];
    const S = part.stagger ?? 0, t = ease(clamp((d - i) * (1 + S) - (part.order ?? 0) * S, 0, 1));
    const mix = (x, y) => x + (y - x) * t;
    return { p: a.p.map((x, k) => mix(x, b.p[k])), s: a.s.map((x, k) => mix(x, b.s[k])), a: mix(a.a, b.a), t, born: a.a < .01 && b.a > .01 };
  };

  function draw() {
    if (!P) return;
    for (const part of P.parts) {
      const now = state(part, depth), m = part.mesh;
      m.visible = now.a > .012;
      m.position.set(...now.p);
      const lift = picked === part ? 1.16 : 1;
      m.scale.set(now.s[0] * lift, now.s[1] * (part.shape === "bar" ? 1 : lift), now.s[2] * lift);
      m.rotation.y = now.born && part.glyph ? (1 - now.t) * Math.PI : 0;
      [].concat(m.material).forEach(x => { x.opacity = now.a; x.depthWrite = now.a > .6; });
      m.castShadow = now.a > .5;
      part.at = now;
    }
    const pts = [];
    for (const [a, b] of P.links ?? []) {
      if (!b.at || b.at.a < .05) continue;
      pts.push(new THREE.Vector3(...(a.at?.p ?? a.p ?? [0, 0, -.4])), new THREE.Vector3(...b.at.p));
    }
    // a fresh buffer each time: the number of lines changes while parts are born
    links.geometry.dispose(); links.geometry = new THREE.BufferGeometry().setFromPoints(pts); links.visible = pts.length > 0;

    const i = clamp(Math.floor(depth), 0, Math.max(steps - 2, 0)), j = Math.min(i + 1, steps - 1), t = ease(depth - i);
    const lo = boxes[i].min.clone().lerp(boxes[j].min, t), hi = boxes[i].max.clone().lerp(boxes[j].max, t);
    const mid = lo.clone().add(hi).multiplyScalar(.5), w = hi.x - lo.x, h = hi.y - lo.y;
    const [W, H] = canvasSize(renderer, stage, camera);
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(h / 2 / tan, w / 2 / (tan * camera.aspect), 9) * 1.07 + 1;
    camera.position.set(mid.x + dist * .12, mid.y + dist * .1, dist); camera.lookAt(mid.x, mid.y, 0);
    renderer?.render(scene, camera);

    const near = Math.round(depth), v = new THREE.Vector3();
    for (const tag of P.tags) {
      const a = tag.keys[i], b = tag.keys[j], text = tag.text(near);
      tag.el.hidden = text == null || Math.abs(depth - near) > .35;
      if (tag.el.hidden) continue;
      if (tag.html !== text) tag.el.innerHTML = tag.html = text;
      layer.place(tag.el, v.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t), camera, W, H);
    }
    onStep(near);
  }

  function frame() {
    raf = 0;
    const gap = target - depth, move = reduced ? gap : Math.sign(gap) * Math.min(Math.abs(gap), Math.max(Math.abs(gap) * .09, .006));
    depth += move;
    if (Math.abs(target - depth) < .004) depth = target;
    draw();
    if (depth !== target) raf = requestAnimationFrame(frame);
  }
  const go = () => { if (!raf) raf = requestAnimationFrame(frame); };

  const ray = new THREE.Raycaster();
  canvas.addEventListener("click", e => {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), camera);
    const hits = ray.intersectObjects(group.children).filter(h => h.object.visible);
    const hit = hits.find(h => h.object.userData.at.a > .5) ?? hits[0];
    picked = hit?.object.userData ?? null;
    if (picked) { if (picked.target && depth > .9) return onOpen(picked.target); onTap(picked.info); }
    go(); draw();
  });

  return {
    load,
    to(k) { target = k; go(); },
    scrub(k) { target = depth = k; draw(); },
    get depth() { return depth; },
    redraw: draw,
  };
}

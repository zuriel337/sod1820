// The tower as a place: one instanced stone per occurrence, three arrangements, seen from outside or from the axis. Rendered on demand only.
// Already on every page. Named here so that this scene shares the bundler's helpers with React; without it the build adds one more file to every page.
import "react";
import "react/jsx-runtime";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { reference, printed } from "./torahRoom2029.js";
import { parashaAt } from "./museumModel2029.js";

const TAU = Math.PI * 2, COURSE = 26, TALL = 18;

export function createHall(host, { room, marks, plan, inside, selected, still, onPick }) {
  const total = marks.at.length, floors = Math.max(8, Math.ceil(total / COURSE)), step = TALL / floors, most = Math.max(...marks.placed), length = room.letters.length;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); renderer.toneMapping = THREE.ACESFilmicToneMapping;
  host.append(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, .05, 120), controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !still; controls.enablePan = false; controls.minDistance = 7; controls.maxDistance = 42; controls.zoomSpeed = .6; controls.enableZoom = false;
  renderer.domElement.style.touchAction = "pan-y";
  const sky = new THREE.HemisphereLight(0xffffff, 0x222222, 1.1), heart = new THREE.PointLight(0xffffff, 90, 26, 1.7), lamp = new THREE.PointLight(0xffffff, 26, 9, 1.6), side = new THREE.DirectionalLight(0xffffff, 1.7);
  side.position.set(9, 12, 10); scene.add(sky, heart, lamp, side);
  const geometry = new RoundedBoxGeometry(1, 1, 1, 2, .09), material = new THREE.MeshStandardMaterial({ roughness: .5, metalness: .12 }), stones = new THREE.InstancedMesh(geometry, material, total);
  stones.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(stones);
  const chosen = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ roughness: .3, emissiveIntensity: 1.5 })); scene.add(chosen);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 64), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })); floor.rotation.x = -Math.PI / 2; floor.position.y = -TALL / 2 - .02; scene.add(floor);
  const plaque = document.createElement("canvas"); plaque.width = 1024; plaque.height = 256;
  const plaqueTexture = new THREE.CanvasTexture(plaque); plaqueTexture.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: plaqueTexture, transparent: true, depthTest: false, toneMapped: false })); scene.add(sign);

  const first = room.parashot.map((_, p) => marks.parasha.indexOf(p));
  const place = (i, kind) => {
    if (kind === "tower") { const course = Math.floor(i / COURSE); return { angle: (i % COURSE + (course % 2) / 2) / COURSE * TAU, y: (course + .5) * step - TALL / 2, r: 3.5 - course / floors * .75, w: TAU * 3.3 / COURSE * .93, h: step * .9, d: 1 }; }
    if (kind === "rings") { const p = marks.parasha[i], n = marks.placed[p], r = .7 + 4.6 * n / most; return { angle: (i - first[p]) / n * TAU, y: (p + .5) * TALL / room.parashot.length - TALL / 2, r, w: Math.min(TAU * r / n * .86, 1.1), h: TALL / room.parashot.length * .78, d: .5 }; }
    const t = marks.at[i] / length; return { angle: t * TAU * 27, y: (t - .5) * TALL, r: 3.6, w: .2, h: .26, d: .5 };
  };
  let from = Array.from({ length: total }, (_, i) => place(i, plan)), to = from, mix = 1, sel = selected, within = inside, frame = 0, last = 0, flight = null, palette, alive = true, visible = true;
  const dummy = new THREE.Object3D(), colour = new THREE.Color();
  const pose = i => { const a = from[i], b = to[i], k = mix < 1 ? mix * mix * (3 - 2 * mix) : 1, m = key => a[key] + (b[key] - a[key]) * k; return { angle: m("angle"), y: m("y"), r: m("r"), w: m("w"), h: m("h"), d: m("d") }; };
  const set = (object, p, grow = 1) => { object.position.set(Math.cos(p.angle) * p.r, p.y, Math.sin(p.angle) * p.r); object.rotation.set(0, -p.angle + Math.PI / 2, 0); object.scale.set(p.w * grow, p.h * grow, p.d * grow); object.updateMatrix(); };
  function lay() { for (let i = 0; i < total; i++) { set(dummy, pose(i)); stones.setMatrixAt(i, dummy.matrix); } stones.instanceMatrix.needsUpdate = true; stones.computeBoundingSphere(); mark(); }
  function mark() {
    const p = pose(sel); set(chosen, p, 1.16);
    const out = within ? p.r - 1.3 : p.r + 1.5;
    lamp.position.set(Math.cos(p.angle) * out, p.y + .3, Math.sin(p.angle) * out); heart.position.set(0, within ? p.y : -TALL / 2 + 2, 0);
    sign.position.set(Math.cos(p.angle) * (within ? p.r - .9 : p.r + .8), p.y + (within ? .85 : 1.45), Math.sin(p.angle) * (within ? p.r - .9 : p.r + .8)); sign.scale.set(within ? 2.6 : 7.6, within ? .65 : 1.9, 1);
  }
  function tint() {
    const current = marks.parasha[sel];
    for (let i = 0; i < total; i++) { const p = marks.parasha[i], grain = ((i * 2654435761) >>> 0) / 4294967296; colour.copy(palette.books[room.parashot[p].book]).multiplyScalar((p === current ? 1.25 : .62) * (.8 + .4 * grain)); stones.setColorAt(i, colour); }
    stones.instanceColor.needsUpdate = true;
    const c = plaque.getContext("2d"), verse = verseOf(marks.at[sel]); c.clearRect(0, 0, 1024, 256); c.direction = "rtl"; c.textAlign = "center"; c.lineJoin = "round";
    c.strokeStyle = palette.back; c.fillStyle = palette.sign; c.lineWidth = 14; c.font = "700 108px Rubik,Arial,sans-serif"; const word = wordOf(marks.at[sel], verse); c.strokeText(word, 512, 112); c.fillText(word, 512, 112);
    c.font = "500 54px Rubik,Arial"; c.lineWidth = 12; const ref = reference(room, verse); c.strokeText(ref, 512, 204); c.fillText(ref, 512, 204); plaqueTexture.needsUpdate = true;
  }
  const verseOf = letter => { let low = 0, high = room.verses.length - 1; while (low < high) { const m = (low + high + 1) >> 1; if (room.starts[m] <= letter) low = m; else high = m - 1; } return low; };
  const wordOf = (letter, verse) => { let at = room.starts[verse]; for (const word of room.verses[verse]) { if (letter < at + word.length) return printed(word); at += word.length; } return ""; };
  function dress() {
    const style = getComputedStyle(host), probe = document.createElement("i"); host.append(probe);
    const rgb = name => { probe.style.color = style.getPropertyValue(name); return getComputedStyle(probe).color; };
    palette = { books: [1, 2, 3, 4, 5].map(n => new THREE.Color(rgb(`--arb-stone-${n}`))), sign: rgb("--arb-ink"), back: rgb("--arb-ground") };
    const lit = new THREE.Color(rgb("--arb-stone-lit")), glow = new THREE.Color(rgb("--arb-glow-solid")), shade = new THREE.Color(rgb("--arb-stone-shade"));
    probe.remove(); chosen.material.color.copy(lit); chosen.material.emissive.copy(glow); heart.color.copy(glow); lamp.color.copy(lit); sky.groundColor.copy(shade); side.color.copy(lit);
    const pool = document.createElement("canvas"); pool.width = pool.height = 256; const g = pool.getContext("2d"), light = g.createRadialGradient(128, 128, 0, 128, 128, 128), base = `#${glow.getHexString()}`; light.addColorStop(0, `${base}aa`); light.addColorStop(.45, `${base}33`); light.addColorStop(1, `${base}00`); g.fillStyle = light; g.fillRect(0, 0, 256, 256);
    floor.material.map?.dispose(); floor.material.map = new THREE.CanvasTexture(pool); floor.material.needsUpdate = true;
    tint(); request();
  }
  const goal = () => {
    const p = place(sel, kind);
    if (within) return { eye: new THREE.Vector3(-Math.cos(p.angle) * p.r * .28, p.y + .35, -Math.sin(p.angle) * p.r * .28), look: new THREE.Vector3(Math.cos(p.angle) * p.r, p.y, Math.sin(p.angle) * p.r) };
    const wide = Math.max(1, 1.02 / camera.aspect), far = 27 * Math.min(wide, 1.35), tilt = .22, a = p.angle + .35; return { eye: new THREE.Vector3(Math.cos(a) * far * Math.cos(tilt), far * Math.sin(tilt) + 1, Math.sin(a) * far * Math.cos(tilt)), look: new THREE.Vector3(0, 0, 0) };
  };
  let kind = plan;
  function fly() { const aim = goal(); controls.enabled = !within; if (still) { camera.position.copy(aim.eye); controls.target.copy(aim.look); camera.lookAt(aim.look); } else flight = { at: performance.now(), eye: camera.position.clone(), look: controls.target.clone(), aim }; request(); }
  const request = () => { if (!frame && alive && visible) { last = performance.now(); frame = requestAnimationFrame(tick); } };
  function tick(now) {
    frame = 0; const passed = Math.min(60, now - last); last = now; let live = false;
    if (mix < 1) { mix = still ? 1 : Math.min(1, mix + passed / 1100); lay(); live = mix < 1; }
    if (flight) {
      const k = Math.min(1, (now - flight.at) / 1000), e = 1 - (1 - k) ** 3; controls.target.lerpVectors(flight.look, flight.aim.look, e);
      if (within) camera.position.lerpVectors(flight.eye, flight.aim.eye, e);
      else { const a = new THREE.Spherical().setFromVector3(flight.eye), b = new THREE.Spherical().setFromVector3(flight.aim.eye); let turn = b.theta - a.theta; turn = ((turn + Math.PI) % TAU + TAU) % TAU - Math.PI; camera.position.setFromSphericalCoords(a.radius + (b.radius - a.radius) * e, a.phi + (b.phi - a.phi) * e, a.theta + turn * e); }
      camera.lookAt(controls.target); if (k < 1) live = true; else flight = null;
    } else if (!within && controls.update()) live = true;
    renderer.render(scene, camera);
    if (live) request();
  }
  controls.addEventListener("change", request);
  const ray = new THREE.Raycaster(); let press = null;
  const down = event => { press = [event.clientX, event.clientY]; flight = null; }, up = event => {
    if (!press || Math.hypot(event.clientX - press[0], event.clientY - press[1]) > 7) return;
    const box = renderer.domElement.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2), camera);
    const hit = ray.intersectObject(stones)[0]; if (hit) onPick(hit.instanceId);
  };
  renderer.domElement.addEventListener("pointerdown", down); renderer.domElement.addEventListener("pointerup", up);
  const sizes = new ResizeObserver(() => { const { clientWidth: w, clientHeight: h } = host; if (!w || !h) return; const fresh = !renderer.domElement.dataset.ready; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); if (fresh) { renderer.domElement.dataset.ready = "1"; const aim = goal(); camera.position.copy(aim.eye); controls.target.copy(aim.look); camera.lookAt(aim.look); controls.enabled = !within; } request(); });
  const sight = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) request(); });
  const theme = new MutationObserver(dress);
  dress(); lay(); sizes.observe(host); sight.observe(host); theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme-2029"] });
  document.fonts?.load?.("700 108px Rubik").then(() => { if (alive) { tint(); request(); } }).catch(() => {});
  return {
    select(i) { if (i === sel) return; sel = Math.max(0, Math.min(total - 1, i)); tint(); mark(); fly(); },
    view(next, enter) { if (next === kind && enter === within) return; if (next !== kind) { from = Array.from({ length: total }, (_, i) => pose(i)); to = Array.from({ length: total }, (_, i) => place(i, next)); mix = 0; kind = next; } within = enter; camera.fov = within ? 62 : 42; camera.updateProjectionMatrix(); mark(); fly(); },
    parasha: () => parashaAt(room, marks.at[sel]),
    destroy() { alive = false; cancelAnimationFrame(frame); sizes.disconnect(); sight.disconnect(); theme.disconnect(); controls.dispose(); geometry.dispose(); material.dispose(); chosen.material.dispose(); floor.geometry.dispose(); floor.material.map?.dispose(); floor.material.dispose(); plaqueTexture.dispose(); sign.material.dispose(); stones.dispose(); renderer.dispose(); renderer.domElement.remove(); },
  };
}

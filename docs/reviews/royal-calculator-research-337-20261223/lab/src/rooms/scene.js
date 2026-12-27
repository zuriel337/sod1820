// A quiet stage: drawn on demand, stopped off screen, disposed on leave. It receives finished blocks and never calculates.
import {
  AmbientLight, BoxGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, EdgesGeometry, Group, HemisphereLight, LineBasicMaterial, LineSegments,
  Mesh, MeshBasicMaterial, PCFSoftShadowMap, ShadowMaterial, MeshStandardMaterial, OrthographicCamera, PlaneGeometry, Scene, SRGBColorSpace, WebGLRenderer, Box3, Vector3,
} from "three";

// Each shape opens from the side that explains it: [yaw, pitch].
const VIEW = { "רגיל": [-0.62, 0.5], "מילוי": [-0.5, 0.72], "קדמי": [-0.86, 0.56], "משולש מילה+משולש הפוך": [-0.3, 1.02], "הכפלה": [-0.62, 0.72] };

export function createScene(host, { still }) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFSoftShadowMap;
  host.appendChild(renderer.domElement);
  const scene = new Scene();
  const camera = new OrthographicCamera(-5, 5, 5, -5, -200, 400);
  const body = new Group();
  scene.add(body);
  const sky = new HemisphereLight(0xffffff, 0x7f8fb0, 1.7), sun = new DirectionalLight(0xffffff, 2), fill = new AmbientLight(0xffffff, 0.3);
  sun.position.set(6, 20, 9); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -0.0006;
  scene.add(sky, sun, fill);
  const floor = new Mesh(new PlaneGeometry(400, 400), new ShadowMaterial({ opacity: 0.4 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const box = new BoxGeometry(1, 1, 1), edges = new EdgesGeometry(box), plane = new PlaneGeometry(1, 1);
  let materials = {}, textures = new Map(), model = null, halves = [], blade = 0, gap = 0, gapTo = 0;
  let yaw = -0.62, pitch = 0.5, yawTo = yaw, pitchTo = pitch, visible = true, frame = 0, drag = null, lastKey = null, size = { w: 0, h: 0 };

  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const makeMaterials = () => {
    Object.values(materials).forEach((m) => m.dispose());
    materials = {
      lead: new MeshStandardMaterial({ color: new Color(css("--solid-lead")), roughness: 0.42, metalness: 0.12 }),
      rest: new MeshStandardMaterial({ color: new Color(css("--solid-rest")), roughness: 0.6, metalness: 0.02 }),
      edge: new LineBasicMaterial({ color: new Color(css("--solid-edge")), transparent: true, opacity: 0.8 }),
    };
    sky.groundColor.set(css("--solid-rest")); // the shaded sides take the palette, not grey
    floor.material.opacity = Number(css("--shade")) || 0.3;
    textures.forEach((t) => { t.map.dispose(); t.dispose(); });
    textures = new Map();
  };
  const glyph = (ch, tone) => {
    const id = ch + tone;
    if (textures.has(id)) return textures.get(id);
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = css(tone === "lead" ? "--solid-lead-ink" : "--solid-rest-ink");
    g.font = "500 92px Rubik, sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(ch, 64, 70);
    const map = new CanvasTexture(c);
    map.colorSpace = SRGBColorSpace; map.anisotropy = 4;
    const m = new MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
    textures.set(id, m);
    return m;
  };
  const clear = () => { while (body.children.length) body.remove(body.children[0]); halves = []; };

  function build(next) {
    model = next;
    clear();
    body.position.set(0, 0, 0); // the frame is measured from a clean origin
    gap = gapTo = 0;
    if (!model) return ask();
    const { blocks, letters, key } = model;
    if (key !== lastKey) { [yawTo, pitchTo] = VIEW[key] || VIEW["רגיל"]; if (!lastKey || still) { yaw = yawTo; pitch = pitchTo; } lastKey = key; }
    const n = letters.length;
    const tall = Math.max(...blocks.map((b) => b.v));
    const plates = key === "הכפלה";
    const top = plates ? Math.max(...blocks.map((b) => b.plate)) : tall;
    const reach = Math.max(n, ...blocks.map((b) => b.z + 1));
    const height = plates ? 1 : key.includes("הפוך") ? Math.max(1.8, n * 0.42) : Math.max(2.9, reach * 0.42);
    let level = 0;
    const order = plates ? [...blocks].sort((a, b) => b.plate - a.plate) : blocks;
    order.forEach((b) => {
      const tone = plates ? (b.part % 2 ? "rest" : "lead") : b.lead === false || b.lead === undefined && b.z > 0 ? "rest" : "lead";
      const part = new Group();
      part.userData.part = b.part;
      let w, h, d, x, y, z;
      if (plates) {
        // Same thickness for all plates, so the volume of a plate is its area: the letter times itself.
        w = d = Math.max(0.03, (b.plate / top) * 6); h = 0.34; x = 0; z = 0; y = level + h / 2; part.userData.level = level; part.userData.step = h + 0.05; level += h + 0.05;
      } else {
        w = d = 0.9; h = Math.max(0.03, (b.v / tall) * height); x = -(b.x - (key.includes("הפוך") ? 0 : (n - 1) / 2)); z = -b.z; y = h / 2;
      }
      const mesh = new Mesh(box, materials[tone]);
      mesh.scale.set(w, h, d); mesh.position.set(x, y, z);
      mesh.castShadow = true; mesh.receiveShadow = true;
      const line = new LineSegments(edges, materials.edge);
      line.scale.copy(mesh.scale); line.position.copy(mesh.position);
      part.add(mesh, line);
      const side = plates ? Math.min(1.2, w * 0.5) : 0.62;
      const show = plates ? w > 0.5 : blocks.length < 90 || b.lead;
      if (show) {
        const face = new Mesh(plane, glyph(b.ch, tone));
        if (plates) { face.position.set(x + w / 2 - side * 0.55, y + h / 2 + 0.004, z + d / 2 - side * 0.55); face.rotation.x = -Math.PI / 2; }
        else if (h > 0.75) face.position.set(x, y + h / 2 - 0.42, z + d / 2 + 0.004);
        else { face.position.set(x, y + h / 2 + 0.004, z); face.rotation.x = -Math.PI / 2; }
        face.scale.set(side, side, 1);
        part.add(face);
      }
      body.add(part); halves.push(part);
    });
    const b = new Box3().setFromObject(body), c = b.getCenter(new Vector3());
    body.position.set(-c.x, -c.y, -c.z);
    body.userData.span = b.getSize(new Vector3());
    place(); fit(); ask();
  }
  function place() {
    const plates = model?.key === "הכפלה";
    const stack = [0, 0]; // after a cut each half settles on the floor by itself
    halves.forEach((p) => {
      const second = blade > 0 && p.userData.part >= blade;
      const first = blade > 0 && !second;
      if (plates) {
        const at = second ? 1 : 0, drop = blade > 0 ? (stack[at] - p.userData.level) * gap : 0;
        stack[at] += p.userData.step;
        p.position.set(first ? gap * 3.2 : second ? -gap * 3.2 : 0, drop, 0);
      }
      else p.position.set(first ? gap * 0.8 : second ? -gap * 0.8 : 0, 0, 0);
    });
  }
  function fit() {
    const s = body.userData.span;
    if (!size.w || !s) return;
    const x = s.x / 2 + gap * (model?.key === "הכפלה" ? 3.2 : 0.8), y = s.y / 2, z = s.z / 2;
    // Exact half extents of the bounding box on the picture plane, so the body always fills the stage.
    const halfW = x * Math.abs(Math.cos(yaw)) + z * Math.abs(Math.sin(yaw));
    const halfH = y * Math.cos(pitch) + (x * Math.abs(Math.sin(yaw)) + z * Math.abs(Math.cos(yaw))) * Math.sin(pitch);
    const k = Math.max((halfW * 2 + 0.7) / size.w, (halfH * 2 + 0.7) / size.h);
    camera.left = (-size.w * k) / 2; camera.right = -camera.left; camera.top = (size.h * k) / 2; camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    floor.position.y = -y;
    const r = Math.hypot(x, y, z) * 1.6, c = sun.shadow.camera;
    if (Math.abs(c.right - r) > 0.05) { c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 0.1; c.far = 90; c.updateProjectionMatrix(); }
  }
  const ask = () => { if (!frame && visible) frame = requestAnimationFrame(draw); };
  function draw() {
    frame = 0;
    const ease = still ? 1 : 0.2;
    yaw += (yawTo - yaw) * ease; pitch += (pitchTo - pitch) * ease; gap += (gapTo - gap) * ease;
    place(); fit();
    camera.position.set(Math.sin(yaw) * Math.cos(pitch) * 50, Math.sin(pitch) * 50, Math.cos(yaw) * Math.cos(pitch) * 50);
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
    if (Math.abs(yawTo - yaw) + Math.abs(pitchTo - pitch) + Math.abs(gapTo - gap) > 0.002) ask();
  }
  const el = renderer.domElement;
  el.style.touchAction = "pan-y";
  const down = (e) => { drag = { x: e.clientX, y: e.clientY, yaw: yawTo, pitch: pitchTo }; el.setPointerCapture(e.pointerId); };
  const move = (e) => { if (!drag) return; yawTo = drag.yaw - (e.clientX - drag.x) * 0.008; pitchTo = Math.max(0.08, Math.min(1.45, drag.pitch + (e.clientY - drag.y) * 0.006)); ask(); };
  const up = () => { drag = null; };
  el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  const ro = new ResizeObserver(([e]) => { size = { w: e.contentRect.width, h: e.contentRect.height }; renderer.setSize(size.w, size.h, false); fit(); ask(); });
  ro.observe(host);
  makeMaterials();
  return {
    build,
    cut(at) { blade = at; gapTo = at ? 1 : 0; ask(); },
    recolor() { makeMaterials(); if (model) build(model); },
    setVisible(v) { visible = v; if (v) ask(); else if (frame) { cancelAnimationFrame(frame); frame = 0; } },
    turn(dx, dy) { yawTo += dx; pitchTo = Math.max(0.08, Math.min(1.45, pitchTo + dy)); ask(); },
    dispose() { if (frame) cancelAnimationFrame(frame); ro.disconnect(); clear(); Object.values(materials).forEach((m) => m.dispose()); textures.forEach((t) => { t.map.dispose(); t.dispose(); }); floor.geometry.dispose(); floor.material.dispose(); box.dispose(); edges.dispose(); plane.dispose(); renderer.dispose(); el.remove(); },
  };
}

// מגדל עוז: one stone per occurrence, 26 stones in a course (the Name fills exactly 70 courses). Canvas 2D, drawn only when something changed.
const TAU = Math.PI * 2, COURSE = 26;
const triple = value => (String(value).match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number);

export function createTower(canvas, { room, marks, onPick, still = false, arranged = false, selected = 0 }) {
  const g = canvas.getContext("2d"), total = marks.at.length, FLOORS = Math.max(8, Math.ceil(total / COURSE)), most = Math.max(...marks.placed);
  const first = room.parashot.map((_, p) => marks.parasha.indexOf(p));
  const stones = Array.from(marks.parasha, (parasha, i) => {
    const course = Math.floor(i / COURSE), count = marks.placed[parasha];
    return { i, parasha, book: room.parashot[parasha].book, grain: ((i * 2654435761) >>> 0) / 4294967296, angle: (i % COURSE) / COURSE * TAU + (course % 2) * TAU / (COURSE * 2), course, ring: (i - first[parasha]) / count * TAU, count };
  });
  let width = 0, height = 0, turn = .6, spin = 0, order = arranged ? 1 : 0, target = order, shown = still ? total : 0, sel = selected, focus = null;
  let frame = 0, last = 0, drag = null, glide = null, faces = [], visible = true, colours;

  const readColours = () => {
    const style = getComputedStyle(canvas), get = name => style.getPropertyValue(name).trim();
    const probe = document.createElement("i"); probe.hidden = true; canvas.after(probe);
    const rgb = name => { probe.style.color = get(name); return triple(getComputedStyle(probe).color); };
    colours = { tones: [1, 2, 3, 4, 5].map(n => rgb(`--arb-stone-${n}`)), shade: rgb("--arb-stone-shade"), lit: rgb("--arb-stone-lit"), glow: rgb("--arb-glow") };
    probe.remove();
  };
  const request = () => { if (!frame && visible) { last = performance.now(); frame = requestAnimationFrame(step); } };
  function step(now) {
    frame = 0;
    const passed = Math.min(50, now - last); last = now;
    let live = false;
    if (shown < total) { shown = Math.min(total, shown + passed * 1.15); live = shown < total; }
    if (Math.abs(target - order) > .002) { order = still ? target : order + (target - order) * Math.min(1, passed / 260); live = true; } else order = target;
    if (glide) { const k = Math.min(1, (now - glide.at) / 650); turn = glide.from + glide.by * (1 - (1 - k) ** 3); if (k < 1) live = true; else glide = null; }
    if (!drag && Math.abs(spin) > .00003) { turn += spin * passed; spin *= .95; live = true; }
    if (width) paint();
    if (live && visible) frame = requestAnimationFrame(step);
  }
  function paint() {
    const e = order * order * (3 - 2 * order), cx = width / 2, base = height * .88, tall = height * .8, R = Math.min(width * .3, tall * .235), tilt = .3, { tones, shade, lit, glow } = colours;
    const lightGlow = (y, radius, squash, strength, mode) => {
      const light = g.createRadialGradient(cx, 0, 0, cx, 0, radius);
      light.addColorStop(0, `rgba(${glow},${strength})`); light.addColorStop(1, `rgba(${glow},0)`);
      g.save(); g.globalCompositeOperation = mode; g.translate(0, y); g.scale(1, squash); g.fillStyle = light; g.fillRect(0, -radius, width, radius * 2); g.restore();
    };
    g.clearRect(0, 0, width, height);
    lightGlow(base, Math.min(width / 2, R * 2.6), tilt, .42, "source-over");
    const active = focus ?? marks.parasha[sel], list = [];
    for (let i = 0; i < shown; i++) {
      const s = stones[i], angle = s.angle * (1 - e) + s.ring * e + turn, arc = TAU / COURSE * (1 - e) + TAU / s.count * e;
      const radius = R * (1 - .22 * s.course / FLOORS) * (1 - e) + (R * 1.5 * s.count / most + 3) * e + (i === sel ? R * .1 : 0);
      list.push({ s, angle, arc, radius, tallness: tall / FLOORS * (1 - e) + tall / room.parashot.length * e, y: s.course * tall / FLOORS * (1 - e) + s.parasha * tall / room.parashot.length * e, depth: Math.sin(angle + arc / 2) });
    }
    list.sort((a, b) => a.y - b.y || a.depth - b.depth);
    const at = (angle, radius, y) => [cx + Math.cos(angle) * radius, base - y + Math.sin(angle) * radius * tilt];
    faces = [];
    for (const { s, angle, arc, radius, tallness, y, depth } of list) {
      const on = s.parasha === active, me = s.i === sel, tone = tones[s.book], gap = arc * .03, light = Math.max(0, Math.cos(angle + arc / 2 - 1.05)), lamp = .62 + .5 * s.grain, power = on ? 1 : .8;
      const colour = k => { const v = Math.min(1, (.2 + .8 * k) * lamp) * power; return `rgb(${tone.map((t, j) => Math.round(Math.min(255, shade[j] * (1 - v) * (me ? 0 : 1) + t * v * (on ? 1.12 : 1) + (on ? 22 : 0))))})`; };
      const steps = Math.max(1, Math.ceil(arc / .25)), rim = Array.from({ length: steps + 1 }, (_, q) => angle + gap + (arc - 2 * gap) * q / steps), top = y + tallness * .92, inner = e > .5 ? 0 : radius * .72;
      const trace = points => { g.beginPath(); points.forEach((p, q) => (q ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); };
      g.fillStyle = colour(.78);
      trace([...rim.map(a => at(a, radius, top)), ...(inner > 1 ? rim.slice().reverse().map(a => at(a, inner, top)) : [at(0, 0, top)])]);
      if (depth > -.12) {
        const face = [...rim.map(a => at(a, radius, top)), ...rim.slice().reverse().map(a => at(a, radius, y))];
        if (me) { g.save(); g.shadowColor = `rgb(${lit})`; g.shadowBlur = 26; }
        g.fillStyle = me ? `rgb(${lit})` : colour(light);
        trace(face);
        if (me) g.restore();
        faces.push([s.i, face]);
      }
    }
    const count = marks.placed[active];
    if (count && shown === total) {
      const low = stones[first[active]].course * tall / FLOORS * (1 - e) + active * tall / room.parashot.length * e, high = (stones[first[active] + count - 1].course + 1) * tall / FLOORS * (1 - e) + (active + 1) * tall / room.parashot.length * e;
      lightGlow(base - (low + high) / 2 + R * tilt * .6, R * 2.1, .42, .34, "lighter");
    }
  }
  const inside = (face, x, y) => { let hit = false; for (let i = 0, j = face.length - 1; i < face.length; j = i++) if ((face[i][1] > y) !== (face[j][1] > y) && x < (face[j][0] - face[i][0]) * (y - face[i][1]) / (face[j][1] - face[i][1]) + face[i][0]) hit = !hit; return hit; };
  const down = event => { drag = { x: event.clientX, moved: 0 }; glide = null; spin = 0; canvas.setPointerCapture?.(event.pointerId); };
  const move = event => { if (!drag) return; const by = event.clientX - drag.x; drag.x = event.clientX; drag.moved += Math.abs(by); turn -= by * .008; spin = still ? 0 : -by * .0004; request(); };
  const up = event => {
    if (drag && drag.moved < 6) { const box = canvas.getBoundingClientRect(), hit = faces.findLast(([, face]) => inside(face, event.clientX - box.left, event.clientY - box.top)); if (hit) onPick?.(hit[0]); }
    drag = null; request();
  };
  const cancel = () => { drag = null; };
  const listeners = [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", cancel]];
  listeners.forEach(([name, run]) => canvas.addEventListener(name, run));
  const sizes = new ResizeObserver(() => { const box = canvas.getBoundingClientRect(), ratio = Math.min(devicePixelRatio || 1, 2); width = box.width; height = box.height; canvas.width = width * ratio; canvas.height = height * ratio; g.setTransform(ratio, 0, 0, ratio, 0, 0); if (width) { request(); } });
  const sight = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) request(); else { cancelAnimationFrame(frame); frame = 0; } });
  const theme = new MutationObserver(() => { readColours(); request(); });
  readColours(); sizes.observe(canvas); sight.observe(canvas); theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme-2029"] });
  return {
    select(index, { face = true } = {}) {
      sel = Math.max(0, Math.min(total - 1, index)); focus = null;
      if (face) { const s = stones[sel], goal = Math.PI / 2 - .25 - (target ? s.ring : s.angle), by = ((goal - turn) % TAU + TAU * 1.5) % TAU - Math.PI; if (still) turn += by; else glide = { from: turn, by, at: performance.now() }; }
      request();
    },
    light(parasha) { focus = parasha; request(); },
    arrange(byParasha) { target = byParasha ? 1 : 0; request(); },
    destroy() { cancelAnimationFrame(frame); sizes.disconnect(); sight.disconnect(); theme.disconnect(); listeners.forEach(([name, run]) => canvas.removeEventListener(name, run)); },
  };
}

// חדר התצפית — the painted layer of the observation room. It draws light only: every number, name and press target is DOM.
// Colours are read from the live theme tokens (no colour is written here). One loop, capped, paused off screen and in a hidden
// tab; under reduced motion it paints once per change.
export const SKY_TOKENS = Object.freeze({
  gold: "var(--r29-gold)", azure: "var(--r29-azure)", violet: "var(--r29-violet)", teal: "var(--r29-teal)", sapphire: "var(--r29-sapphire)",
  amber: "var(--r29-amber)", danger: "var(--s29-danger,var(--r29-rose))", raziel: "var(--s29-raziel-violet,var(--r29-violet))",
  ink: "var(--s29-ink)", page: "var(--s29-page)",
});
const GROUP_HUE = { people: "teal", mind: "violet", realm: "gold", fort: "sapphire" };
const FRAME_MS = 33;

// A token may be color-mix() or any other syntax; painting one pixel turns it into plain channels.
function readTokens(host) {
  const probe = document.createElement("span");
  probe.hidden = true;
  host.appendChild(probe);
  const dot = document.createElement("canvas");
  dot.width = dot.height = 1;
  const pen = dot.getContext("2d", { willReadFrequently: true });
  const out = {};
  for (const [name, value] of Object.entries(SKY_TOKENS)) {
    probe.style.color = value;
    pen.clearRect(0, 0, 1, 1);
    pen.fillStyle = getComputedStyle(probe).color;
    pen.fillRect(0, 0, 1, 1);
    out[name] = Array.from(pen.getImageData(0, 0, 1, 1).data.slice(0, 3));
  }
  probe.remove();
  return out;
}

const seeded = i => ((Math.sin(i * 91.7) * 43758.5453) % 1 + 1) % 1;
const STARS = Array.from({ length: 130 }, (_, i) => ({ x: seeded(i + 1), y: seeded(i + 211), s: 0.4 + (i % 5) * 0.24 }));

export function createSky(canvas, stage) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { set() {}, theme() {}, destroy() {} };
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  let scene = null, colors = null, night = true, W = 0, H = 0, raf = 0, last = 0, onScreen = true, spots = new Map(), started = performance.now();

  const rgba = (name, a) => { const c = colors[name] || colors.ink; return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
  const shine = a => rgba(night ? "ink" : "page", a);

  const measure = () => {
    const box = canvas.getBoundingClientRect();
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    if (box.width !== W || box.height !== H) {
      W = box.width; H = box.height;
      canvas.width = Math.max(1, Math.round(W * ratio)); canvas.height = Math.max(1, Math.round(H * ratio));
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    spots = new Map();
    for (const slot of stage.querySelectorAll("[data-orb-slot]")) {
      const r = slot.getBoundingClientRect();
      if (r.width) spots.set(slot.dataset.orbSlot, { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2, size: r.width });
    }
  };

  const glow = (x, y, radius, name, a) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, rgba(name, a)); g.addColorStop(1, rgba(name, 0));
    ctx.fillStyle = g; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  };

  const sky = t => {
    glow(W * 0.24 + Math.sin(t * 0.07) * 36, H * 0.3, W * 0.4, "sapphire", night ? 0.3 : 0.12);
    glow(W * 0.52, H * 0.56 + Math.cos(t * 0.05) * 28, W * 0.32, "violet", night ? 0.13 : 0.07);
    glow(W * 0.88, H * 0.08, W * 0.28, "gold", night ? 0.09 : 0.09);
    if (night) STARS.forEach((s, i) => {
      ctx.fillStyle = rgba("ink", 0.14 + 0.2 * (1 + Math.sin(t * 0.8 + i)) / 2);
      ctx.beginPath(); ctx.arc(s.x * W, s.y * H * 0.92, s.s, 0, 7); ctx.fill();
    });
    ctx.lineWidth = 1;
    for (let k = 0; k < 3; k++) {
      ctx.strokeStyle = rgba("gold", 0.24 - k * 0.07);
      ctx.beginPath(); ctx.ellipse(W * 0.5, H * (1.3 + k * 0.045), W * (0.74 + k * 0.05), H * (0.52 + k * 0.03), 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    }
  };

  // The ribbons: real daily series under the room. Square-root height, so one large day does not flatten the rest.
  const xOf = (i, n) => W * 0.02 + W * 0.96 * i / Math.max(1, n - 1);
  const floor = () => H - 146;   // above the time line and its words
  const yOf = (r, i, offset, t) => floor() - (r.n[i] || 0) * Math.min(H, 600) * r.amp + offset * (5 + 12 * (1 - (r.n[i] || 0))) + Math.sin(t * 0.5 + i * 0.45 + offset * 2.4) * (2 + Math.abs(offset) * 6);
  const trace = (r, offset, t) => {
    const n = r.n.length;
    ctx.beginPath();
    let px = xOf(0, n), py = yOf(r, 0, offset, t);
    ctx.moveTo(px, py);
    for (let i = 1; i < n; i++) {
      const x = xOf(i, n), y = yOf(r, i, offset, t), mid = (px + x) / 2;
      ctx.bezierCurveTo(mid, py, mid, y, x, y); px = x; py = y;
    }
  };
  const ribbons = t => {
    const fade = scene.focus ? 0.3 : 1;
    ctx.globalCompositeOperation = night ? "lighter" : "source-over";
    for (const r of scene.ribbons) {
      for (let k = -5; k <= 5; k++) {
        if (!k) continue;
        ctx.strokeStyle = rgba(r.hue, (night ? 0.13 : 0.18) * (1 - Math.abs(k) / 7) * fade); ctx.lineWidth = 0.8;
        trace(r, k / 5, t); ctx.stroke();
      }
      ctx.strokeStyle = rgba(r.hue, 0.8 * fade); ctx.lineWidth = r.main ? 2.4 : 1.3;
      trace(r, 0, t); ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
    const main = scene.ribbons.find(r => r.main);
    if (!main || scene.focus) return;
    const n = main.n.length, x = xOf(scene.day, n);
    const top = floor() - H * 0.2, line = ctx.createLinearGradient(0, top, 0, floor());
    line.addColorStop(0, rgba("gold", 0)); line.addColorStop(1, rgba("gold", 0.75));
    ctx.strokeStyle = line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, floor()); ctx.stroke();
    for (const r of scene.ribbons) { ctx.fillStyle = rgba(r.hue, 1); ctx.beginPath(); ctx.arc(x, yOf(r, scene.day, 0, t), 3.6, 0, 7); ctx.fill(); }
    // One point of light per visitor who is on the site now, travelling the last days of the traffic ribbon.
    const people = scene.day === n - 1 ? Math.min(60, scene.visitors || 0) : 0;
    for (let k = 0; k < people; k++) {
      const u = still.matches ? k / people : (t * 0.06 + k / people) % 1;
      const p = Math.max(0, n - 7) + u * Math.min(6, n - 1), i = Math.floor(p), f = p - i, ease = f * f * (3 - 2 * f);
      const y = yOf(main, i, 0, t) * (1 - ease) + yOf(main, Math.min(n - 1, i + 1), 0, t) * ease;
      ctx.fillStyle = rgba(main.hue, 0.26); ctx.beginPath(); ctx.arc(xOf(p, n), y, 6.5, 0, 7); ctx.fill();
      ctx.fillStyle = rgba("ink", 0.95); ctx.beginPath(); ctx.arc(xOf(p, n), y, 1.9, 0, 7); ctx.fill();
    }
  };

  // The focused domain's daily history as a ring of light around it.
  const ring = (spot, radius, orb) => {
    const rows = scene.ring;
    if (!rows?.length) return;
    const values = rows.map(r => r.value).filter(v => v != null);
    const max = Math.max(1e-9, ...values), min = Math.min(...values);
    const inner = radius * 1.3, length = radius * 0.62;
    rows.forEach((row, i) => {
      if (row.value == null) return;
      const a = -Math.PI / 2 + Math.PI * 2 * i / rows.length;
      const v = scene.ringFromMin ? 0.2 + 0.8 * (row.value - min) / Math.max(1e-9, max - min) : Math.sqrt(row.value / max);
      const on = i === scene.ringAt;
      ctx.strokeStyle = on ? rgba("gold", 1) : rgba(orb.hue, 0.35 + 0.55 * i / rows.length);
      ctx.lineWidth = on ? 6 : 3.5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(spot.x + Math.cos(a) * inner, spot.y + Math.sin(a) * inner);
      ctx.lineTo(spot.x + Math.cos(a) * (inner + 3 + v * length), spot.y + Math.sin(a) * (inner + 3 + v * length)); ctx.stroke();
    });
    ctx.lineCap = "butt";
  };

  const WEIGHT = { hot: 0.56, warm: 0.4, calm: 0.27, unknown: 0.27 };
  const orbit = (orb, index, t) => {
    const spot = spots.get(orb.id);
    if (!spot) return;
    const focused = scene.focus === orb.id;
    const urgent = orb.weight === "hot";
    const radius = spot.size * (focused ? 0.62 : WEIGHT[orb.weight]);
    const sway = still.matches || focused ? 0 : Math.sin(t * 0.6 + index * 1.7) * 2.4;
    const x = spot.x, y = spot.y + sway;
    const hue = orb.id === "raziel" ? "raziel" : GROUP_HUE[orb.group];
    ctx.globalAlpha = scene.focus && !focused ? 0.2 : orb.dim ? 0.28 : 1;
    if (urgent) {
      const beat = still.matches ? 0.5 : (t * 0.5 + index * 0.23) % 1;
      const warning = orb.level === "critical" ? "danger" : "amber";
      glow(x, y, radius * 2.2, warning, 0.3);
      ctx.strokeStyle = rgba(warning, 0.7 * (1 - beat)); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(x, y, radius * (1.05 + beat * 0.75), 0, 7); ctx.stroke();
    }
    if (orb.weight !== "unknown") {
      const body = ctx.createRadialGradient(x - radius * 0.35, y - radius * 0.4, radius * 0.05, x, y, radius);
      body.addColorStop(0, shine(0.95)); body.addColorStop(0.17, rgba(hue, night ? 0.9 : 0.55));
      body.addColorStop(0.72, rgba(hue, night ? 0.2 : 0.26)); body.addColorStop(1, rgba(hue, night ? 0.62 : 0.72));
      ctx.fillStyle = body; ctx.beginPath(); ctx.arc(x, y, radius, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = rgba(urgent ? (orb.level === "critical" ? "danger" : "amber") : orb.weight === "warm" ? "amber" : hue, 0.9);
    ctx.lineWidth = urgent ? 2 : 1.2; ctx.setLineDash(orb.weight === "unknown" ? [3, 5] : []);
    ctx.beginPath(); ctx.arc(x, y, radius, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    if (radius > spot.size * 0.3) {
      ctx.strokeStyle = rgba("gold", 0.55); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(x, y, radius * 1.42, radius * 0.34, -0.35 + Math.sin(t * 0.2 + index) * 0.07, -0.15, Math.PI + 0.15); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (focused) ring({ x, y }, radius, { hue });
  };

  const paint = t => {
    if (!scene || !colors || !W) return;
    ctx.clearRect(0, 0, W, H);
    sky(t);
    ribbons(t);
    const order = { unknown: 0, calm: 1, warm: 2, hot: 3 };
    scene.orbs.map((orb, index) => [orb, index]).sort((a, b) => (a[0].id === scene.focus) - (b[0].id === scene.focus) || order[a[0].weight] - order[b[0].weight])
      .forEach(([orb, index]) => orbit(orb, index, t));
  };

  const loop = now => {
    raf = 0;
    if (now - last >= FRAME_MS || still.matches) { last = now; paint(still.matches ? 0 : (now - started) / 1000); }
    if (!still.matches && onScreen && !document.hidden) schedule();
  };
  function schedule() { if (!raf) raf = requestAnimationFrame(loop); }
  const redraw = () => { measure(); last = 0; schedule(); };

  const resize = typeof ResizeObserver === "function" ? new ResizeObserver(redraw) : null;
  resize?.observe(stage);
  const seen = typeof IntersectionObserver === "function" ? new IntersectionObserver(entries => { onScreen = entries.some(e => e.isIntersecting); if (onScreen) schedule(); }) : null;
  seen?.observe(stage);
  const wake = () => { if (!document.hidden) redraw(); };
  document.addEventListener("visibilitychange", wake);
  still.addEventListener?.("change", redraw);
  document.fonts?.ready.then(() => { if (scene) redraw(); });

  return {
    set(next) { scene = next; redraw(); },
    theme(isNight) { night = isNight; colors = readTokens(stage); redraw(); },
    destroy() {
      cancelAnimationFrame(raf); raf = 0; scene = null;
      resize?.disconnect(); seen?.disconnect();
      document.removeEventListener("visibilitychange", wake);
      still.removeEventListener?.("change", redraw);
    },
  };
}

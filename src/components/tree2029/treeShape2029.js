// The one tree of light: its shape, and nothing else (337, 25.12.2026). A trunk of strands rises from the material, divides into one branch for every wing, and each branch
// carries its own leaves. The same shape stands on every researcher's page and in the World; what differs is only what is true: which wings there are and how much each holds.
// Pure numbers in stage pixels, measured from the fork of the tree (x to the right, y up, z toward the reader). It reads nothing and knows no person and no subject.
export const TRUNK = .34, LEAVES_MOST = Object.freeze({ narrow: 84, wide: 150 });

export function seedOf(text) { let sum = 2166136261; for (const char of String(text)) sum = Math.imul(sum ^ char.codePointAt(0), 16777619) >>> 0; return sum; }
export function dice(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const mix = (a, b, t) => a + (b - a) * t, smooth = (t) => t * t * (3 - 2 * t), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const curve = ([a, b, c, d], t) => { const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1, 2].map((i) => a[i] * k[0] + b[i] * k[1] + c[i] * k[2] + d[i] * k[3]); };

/** How many leaves a branch shows: every item it holds, up to what a stage can carry. The exact number is written beside its name. */
export const leavesOf = (count, narrow) => Math.min(Math.max(0, Math.round(count || 0)), LEAVES_MOST[narrow ? "narrow" : "wide"]);

/** The frame of a stage: where the fork stands and how far the crown reaches. */
export function treeFrame(width, height) {
  const narrow = width < 760, fork = Math.round(height * (narrow ? .8 : .82));
  return { width, height, narrow, fork, reachX: narrow ? width / 2 - 46 : Math.min(width / 2 - 110, 520), reachY: fork - (narrow ? 34 : 44), trunk: height - fork + 70 };
}

/** The view of the whole tree, and a near view of each branch. `yaw` turns the tree itself, so the chosen branch comes to face the reader. */
export function growTree({ wings, frame, seed = "tree" }) {
  const roll = dice(seedOf(seed)), n = wings.length, { narrow, reachX, reachY, trunk } = frame, strands = [], twigs = [], leaves = [], tips = [], cams = [];
  const box = { w: frame.width * (narrow ? .94 : .8), h: frame.height * (narrow ? .7 : .68) }, near = narrow ? 2.1 : 1.9;
  const total = wings.reduce((sum, wing) => sum + strandsOf(wing.count), 0); let order = 0;
  wings.forEach((wing, w) => {
    // Right to left along the crown, the order in which the reader steps from branch to branch.
    const at = n === 1 ? .5 : w / (n - 1), edge = n < 4 ? 32 : n < 6 ? 18 : 9, angle = mix(edge, 180 - edge, at) * Math.PI / 180, inner = n > 5 && w % 2 ? (narrow ? .7 : .78) : 1;
    const full = .8 + .2 * Math.min(1, Math.log2((wing.count || 0) + 1) / 7), reach = inner * full;
    const tip = [Math.cos(angle) * reachX * reach, (Math.sin(angle) * .9 + .1) * reachY * reach, (w % 2 ? -1 : 1) * (narrow ? 34 : 70)];
    const spine = [[0, 0, 0], [tip[0] * .06, Math.max(46, tip[1] * .46), 0], [tip[0] * .66, tip[1] * .84 + 18, tip[2] * .6], tip], core = curve(spine, .74);
    // The camera of this branch: turned toward it, near, with the middle of its leaves in the middle of the stage.
    const yaw = (angle - Math.PI / 2) * .42, cam = { yaw, pitch: .06, zoom: near, target: core, x: frame.width / 2, y: frame.height * .47 }; cams.push(cam); tips.push(tip);
    const own = strandsOf(wing.count);
    for (let s = 0; s < own; s += 1, order += 1) {
      const phase = order / total * Math.PI * 2, r = Math.sqrt(.12 + .88 * roll()) * (narrow ? 19 : 32) * Math.min(1, .5 + total / 70), lift = [roll() - .5, roll() - .5, roll() - .5], ends = .72 + roll() * .3, points = [];
      for (let i = 0; i <= 44; i += 1) {
        const t = i / 44; let p;
        if (t < TRUNK) { const k = t / TRUNK, turn = phase + k * 4.4, root = 1 + 4.5 * (1 - Math.min(1, k * 2.6)) ** 2; p = [Math.cos(turn) * r * root * mix(1.15, .72, k), -trunk * (1 - k), Math.sin(turn) * r * root * mix(1.15, .72, k)]; }
        else { const k = (t - TRUNK) / (1 - TRUNK), turn = phase + 4.4 + k * 1.6, u = k * ends, body = curve(spine, u), thin = r * .72 * (1 - k) ** 1.5, wide = smooth(k) * (narrow ? 34 : 58); p = [body[0] + Math.cos(turn) * thin + lift[0] * wide, body[1] + lift[1] * wide, body[2] + Math.sin(turn) * thin + lift[2] * wide * 1.6]; }
        points.push(...p);
      }
      strands.push({ wing: w, seed: roll(), width: mix(.7, 1.6, roll() ** 1.6) * (narrow ? .82 : 1), from: 0, to: 1, points });
    }
    // Boughs: a few strong arms of the branch, each into its own part of the near view. Every leaf hangs close to a bough, as on a tree, and never far from it in the air.
    const count = leavesOf(wing.count, narrow), swell = .5 + .5 * Math.min(1, Math.log2(count + 1) / 6), arms = clamp(Math.round(Math.sqrt(count) * (narrow ? .95 : 1.05)), count > 2 ? 3 : 1, narrow ? 9 : 13), boughs = [];
    for (let b = 0; b < arms; b += 1) { const a = b * 2.399963 + w, d = Math.sqrt((b + .7) / arms) * swell, z = (roll() - .5) * (narrow ? 110 : 200), end = unproject(cam, [cam.x + Math.cos(a) * d * box.w * .47, cam.y + Math.sin(a) * d * box.h * .47], z), u = clamp(.42 + .5 * roll(), 0, 1), from = curve(spine, u), along = curve(spine, Math.min(1, u + .16)), t = mix(TRUNK, 1, u);
      const arm = [from, along, [mix(along[0], end[0], .62), mix(along[1], end[1], .62) + 9, mix(along[2], end[2], .62)], end], points = []; for (let i = 0; i <= 16; i += 1) points.push(...curve(arm, i / 16)); boughs.push({ arm, t });
      for (let k = 0; k < 2; k += 1) twigs.push({ wing: w, seed: roll(), width: k ? .5 : 1.05, from: t, to: .97, points: k ? points.map((v, i) => v + (roll() - .5) * 2.4 * Math.min(1, i / 24)) : points }); }
    const hang = (to, size, kind, own = null) => { let best = own; if (!best) for (const { arm, t } of boughs) for (let i = 4; i <= 16; i += 2) { const at = curve(arm, i / 16), far = (at[0] - to[0]) ** 2 + (at[1] - to[1]) ** 2 + (at[2] - to[2]) ** 2 * .4; if (!best || far < best.far) best = { at, far, t: mix(t, .97, i / 16) }; }
      const from = best?.at || tip, t = best?.t || .9, points = [], bend = [(roll() - .5) * 3, kind ? 4 : -1.5 - roll() * 2, 0]; for (let i = 0; i <= 5; i += 1) { const k = i / 5, arc = Math.sin(Math.PI * k); points.push(...[0, 1, 2].map((d) => mix(from[d], to[d], k) + bend[d] * arc)); }
      twigs.push({ wing: w, seed: roll(), width: kind ? .7 : .3, from: t, to: 1, points }); leaves.push({ wing: w, seed: roll(), size, at: to, t: mix(t, 1, .7), kind }); };
    // What a branch offers by name (its numbers, its topics, its months) hangs where the near view can show it in full.
    // Many hang in a spiral; a few large ones (pictures) in rows, the newest on the right.
    const hung = wing.fruits || [], large = hung.length > 1 && hung.length < 7 && hung.every((fruit) => fruit.h > 90), row = large ? narrow ? 2 : hung.length : 1;
    const fruits = settle(hung.map((fruit, i, every) => { const a = i * 2.399963 + .6, d = Math.sqrt((i + .55) / Math.max(1, every.length)); return { w: fruit.w, h: fruit.h, ...large ? { x: box.w * (1 - (i % row + .5) / row), y: box.h * (Math.floor(i / row) + .5) / Math.ceil(hung.length / row) + (i % 2 ? 12 : -12) } : { x: box.w / 2 + Math.cos(a) * d * box.w * .46, y: box.h / 2 + Math.sin(a) * d * box.h * .46 } }; }), box);
    wing.fruits?.forEach((fruit, i) => { const spot = fruits[i], z = (roll() - .5) * (narrow ? 60 : 110); hang(unproject(cam, [cam.x + spot.x - box.w / 2, cam.y + spot.y - box.h / 2 - fruit.h * .5 - 4], z), 3.2 + 1.8 * (fruit.weight || 0), 1 + i); });
    // The other leaves grow forward out of their bough, a little to each of its sides.
    for (let i = 0; i < count - (wing.fruits?.length || 0); i += 1) { const { arm, t } = boughs[i % boughs.length], u = .2 + .78 * Math.sqrt(roll()), at = curve(arm, u), ahead = curve(arm, Math.min(1.08, u + .1)), way = [ahead[0] - at[0], ahead[1] - at[1]], long = Math.hypot(...way) || 1, side = (i % 2 ? 1 : -1) * (.45 + roll() * .55), d = (narrow ? 9 : 14) * (.55 + roll() * .8);
      const to = [at[0] + (way[0] / long * .8 - way[1] / long * side) * d, at[1] + (way[1] / long * .8 + way[0] / long * side) * d + d * .25, at[2] + (roll() - .5) * d * 2.4]; hang(to, 1.5 + roll() * roll() * 2.4, 0, { at, t: mix(t, .97, u) }); }
  });
  const all = { yaw: 0, pitch: 0, zoom: 1, target: [0, 0, 0], x: frame.width / 2, y: frame.fork };
  // The names of the wings stand at the ends of their branches; where two would meet, both give way.
  const spots = tips.map((tip) => project(all, tip)), names = settle(wings.map((wing, w) => ({ w: wing.w || 96, h: wing.h || 56, x: spots[w].x, y: spots[w].y })), { w: frame.width, h: frame.fork - 34 }, 6);
  return { strands, twigs, leaves, tips, cams, all, names: names.map((name, w) => ({ x: name.x - spots[w].x, y: name.y - spots[w].y })) };
}
const strandsOf = (count) => Math.round(clamp(3 + Math.log2((count || 0) + 1) * 1.15, 3, 13));

/** Rectangles (centre, width, height) pushed apart until none covers another, inside their box. */
export function settle(rects, box, gap = 8) {
  const all = rects.map((rect) => ({ ...rect })), hold = (r) => { r.x = clamp(r.x, r.w / 2, Math.max(r.w / 2, box.w - r.w / 2)); r.y = clamp(r.y, r.h / 2, Math.max(r.h / 2, box.h - r.h / 2)); };
  all.forEach(hold);
  for (let round = 0; round < 160; round += 1) { let moved = false;
    for (let i = 0; i < all.length; i += 1) for (let j = i + 1; j < all.length; j += 1) { const a = all[i], b = all[j], dx = b.x - a.x, dy = b.y - a.y, ox = (a.w + b.w) / 2 + gap - Math.abs(dx), oy = (a.h + b.h) / 2 + 2 - Math.abs(dy); if (ox <= 0 || oy <= 0) continue; moved = true;
      if (ox < oy) { const s = (dx < 0 ? -1 : 1) * ox * .52; a.x -= s; b.x += s; } else { const s = (dy < 0 ? -1 : 1) * oy * .52; a.y -= s; b.y += s; } hold(a); hold(b); }
    if (!moved) break; }
  return all;
}

export const DEPTH = 900;
/** One camera for the light and for the words: where a point of the tree stands on the stage. */
export function project(cam, [px, py, pz]) {
  const x = px - cam.target[0], y = py - cam.target[1], z = pz - cam.target[2], cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const rx = (x * cy + z * sy) * cam.zoom, rz = (-x * sy + z * cy) * cam.zoom, ry = (y * cp) * cam.zoom - rz * sp, dz = rz * cp + y * sp * cam.zoom, k = DEPTH / Math.max(120, DEPTH - dz);
  return { x: cam.x + rx * k, y: cam.y - ry * k, z: dz, k };
}
/** The point of the tree that this camera shows at a place of the stage, at a depth of its own. */
export function unproject(cam, [sx, sy], z) {
  const k = DEPTH / (DEPTH - z), rx = (sx - cam.x) / k / cam.zoom, ry0 = (cam.y - sy) / k, cy = Math.cos(cam.yaw), s = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  // Undo the pitch, then the turn.
  const y = (ry0 * cp + z * sp) / cam.zoom, rz = (z * cp - ry0 * sp) / cam.zoom;
  return [cam.target[0] + rx * cy - rz * s, cam.target[1] + y, cam.target[2] + rx * s + rz * cy];
}
export function between(a, b, t) { const k = clamp(t, 0, 1), dip = Math.sin(Math.PI * k) * .22 * Math.min(a.zoom, b.zoom) * (a.zoom > 1.2 && b.zoom > 1.2 ? 1 : 0);
  return { yaw: mix(a.yaw, b.yaw, k), pitch: mix(a.pitch, b.pitch, k), zoom: mix(a.zoom, b.zoom, k) - dip, x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), target: a.target.map((v, i) => mix(v, b.target[i], k)) }; }

// The one course that the firmament and the river share. In the sky it is a wide band of numbers; below the horizon it is the river of the days.
// The same formula runs in the light's shader (hallLight2029.js), so a star, a day's spring and the drawn water always meet.
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export const ease = (value) => { const t = clamp(value, 0, 1); return t * t * (3 - 2 * t); };
export function courseAt(y, { width, sky, narrow }) {
  const fall = ease(y / sky), run = clamp((y - sky) / 420, 0, 1), sway = Math.sin((y - sky) / (narrow ? 230 : 330)) * run;
  const from = width * (narrow ? .5 : .3), to = narrow ? width - 3 : width * .5;
  return { x: from + (to - from) * fall * fall + sway * (narrow ? 5 : Math.min(74, width * .055)), half: (narrow ? width * .44 : width * .3) * (1 - fall) + (narrow ? 13 : 58) };
}
const GOLDEN = 2.399963;
/** Stars of the sky: a number's size is how many phrases the researcher gave it. They stand along the band, and no two labels touch. */
export function placeStars(entries, frame) {
  const { width, sky, narrow } = frame, top = narrow ? 34 : 40, low = sky - (narrow ? 74 : 150), right = narrow ? width : width * .66;
  const most = Math.max(1, ...entries.map((entry) => entry.weight));
  const stars = entries.map((entry, index, all) => {
    const reach = Math.sqrt((index + .5) / all.length), angle = index * GOLDEN + 2.2, near = Math.sqrt(entry.weight / most);
    const y = top + (low - top) * (.5 + Math.sin(angle) * reach * .5), course = courseAt(y, frame), size = (narrow ? 15 : 16) + near * (narrow ? 13 : 24);
    return { ...entry, near, size, x: course.x + Math.cos(angle) * reach * course.half * .98, y, w: Math.max(46, String(entry.label).length * size * .62 + 14), h: Math.max(46, size * 1.25 + 16) };
  });
  for (let round = 0; round < 400; round += 1) {
    let moved = false;
    for (let i = 0; i < stars.length; i += 1) for (let j = i + 1; j < stars.length; j += 1) {
      const a = stars[i], b = stars[j], dx = b.x - a.x, dy = b.y - a.y, ox = (a.w + b.w) / 2 - Math.abs(dx), oy = (a.h + b.h) / 2 - Math.abs(dy);
      if (ox <= 0 || oy <= 0) continue; moved = true;
      // In a crowded corner the short way out can be closed; every few rounds the other way is tried.
      if (round > 40 && (i + j + round) % 4 === 0 ? ox >= oy : ox < oy) { const push = (ox / 2 + .5) * (dx < 0 ? -1 : 1); a.x -= push; b.x += push; } else { const push = (oy / 2 + .5) * (dy < 0 ? -1 : 1); a.y -= push; b.y += push; }
    }
    for (const star of stars) { star.x = clamp(star.x, star.w / 2, right - star.w / 2); star.y = clamp(star.y, top, low); }
    if (!moved) break;
  }
  return stars;
}
/** The days on which a number was written: the day its phrase was added, and the day of a message that writes it. */
export const daysOfNumber = (entry) => new Set([...entry.rows.map((row) => row.createdAt?.slice(0, 10)), ...entry.mentions.map((item) => item.day)].filter(Boolean));

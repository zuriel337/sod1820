// לבנת הספיר: every letter of the Torah on one lapis board, in order, five strips. Lit letters are gold flecks in the stone.
import { BOOKS, number } from "./torahRoom2029.js";
const CHAPTER = [0, 1, 2, 3, 4];

export function createSapphire(canvas, { room, marks, onPoint }) {
  const g = canvas.getContext("2d"), all = room.letters, starts = [...CHAPTER.map(b => room.starts[room.refs.findIndex(ref => ref[0] === b)]), all.length];
  const longest = Math.max(...CHAPTER.map(b => starts[b + 1] - starts[b]));
  let lit, inBooks, plan = null, width = 0;
  const load = next => { marks = next; lit = new Uint8Array(all.length); marks.at.forEach((at, i) => lit.fill(1, at, at + marks.wide(i))); inBooks = CHAPTER.map(b => room.parashot.reduce((sum, p, i) => sum + (p.book === b ? marks.perParasha[i] : 0), 0)); };
  load(marks);
  function paint() {
    width = canvas.clientWidth; if (!width) return;
    const ratio = Math.min(devicePixelRatio || 1, 3), small = width < 700, sx = small ? .5 : 1, sy = small ? 1 : Math.max(1.35, Math.min(2, innerHeight * .0021));
    const cells = Math.floor(width / sx), column = small ? 20 : 22, pitch = column + 3, rows = Math.ceil(longest / column / Math.floor(cells / pitch)), gap = 28 / sy, height = 5 * (rows + gap) * sy;
    canvas.width = width * ratio; canvas.height = height * ratio; canvas.style.height = `${height}px`;
    plan = { cells, column, pitch, rows, gap, sx, sy };
    const style = getComputedStyle(canvas), gold = style.getPropertyValue("--arb-fleck").trim(), label = style.getPropertyValue("--arb-label").trim(), soft = style.getPropertyValue("--arb-label-soft").trim();
    const board = document.createElement("canvas"); board.width = cells; board.height = rows;
    const b = board.getContext("2d"), amount = marks.at.length, rare = amount < 9000, fleck = small ? 1.4 : marks.kind === "letter" ? 2.4 : 2;
    g.setTransform(ratio, 0, 0, ratio, 0, 0); g.clearRect(0, 0, width, height);
    for (const book of CHAPTER) {
      const image = b.createImageData(cells, rows), data = image.data, flecks = [], top = (book * (rows + gap) + gap) * sy;
      for (let i = starts[book]; i < starts[book + 1]; i++) {
        const j = i - starts[book], c = Math.floor(j / (column * rows)), r = j - c * column * rows, y = Math.floor(r / column), x = cells - 1 - (c * pitch + r % column), o = 4 * (y * cells + x), on = lit[i] === 1;
        if (on && rare) flecks.push(x, y);
        if (on && !rare) { data[o] = 255; data[o + 1] = 215; data[o + 2] = 106; }
        else { const grain = ((i * 2654435761) >>> 0) / 4294967296, wave = .5 + .5 * Math.sin(j / 2600 + Math.sin(y / 17) * 1.3), l = .55 + .3 * grain + .35 * wave; data[o] = 38 * l + 20 * wave; data[o + 1] = 84 * l + 18 * wave; data[o + 2] = 190 * l + 20; }
        data[o + 3] = 255;
      }
      b.putImageData(image, 0, 0); g.drawImage(board, 0, top, cells * sx, rows * sy);
      g.fillStyle = gold; for (let i = 0; i < flecks.length; i += 2) g.fillRect(flecks[i] * sx - (fleck - sx) / 2, top + flecks[i + 1] * sy - (fleck - sy) / 2, fleck, fleck);
      g.direction = "rtl"; g.textAlign = "right"; g.fillStyle = label; g.font = "600 16px Rubik,Arial"; g.fillText(BOOKS[book], width, top - 8);
      const wide = g.measureText(BOOKS[book]).width; g.fillStyle = soft; g.font = "15px Rubik,Arial"; g.fillText(number(inBooks[book]), width - wide - 12, top - 8);
    }
  }
  const sizes = new ResizeObserver(() => { if (canvas.clientWidth !== width) { paint(); onPoint?.(null); } });
  sizes.observe(canvas);
  const theme = new MutationObserver(paint); theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme-2029"] });
  paint();
  return {
    light(next) { load(next); paint(); }, isLit: i => lit[i] === 1,
    place(letter) { if (!plan) return { x: 0, y: 0 }; const { cells, column, pitch, rows, gap, sx, sy } = plan; let book = 4; while (letter < starts[book]) book--; const j = letter - starts[book], c = Math.floor(j / (column * rows)), r = j - c * column * rows; return { x: (cells - 1 - (c * pitch + r % column)) * sx, y: (book * (rows + gap) + gap + Math.floor(r / column)) * sy, width, height: canvas.clientHeight }; },
    letterAt(px, py) { if (!plan) return 0; const { cells, column, pitch, rows, gap, sx, sy } = plan, y = py / sy, book = Math.max(0, Math.min(4, Math.floor(y / (rows + gap)))), row = Math.min(rows - 1, Math.max(0, Math.floor(y - book * (rows + gap) - gap))), x = cells - 1 - px / sx, c = Math.max(0, Math.floor(x / pitch)), r = Math.min(column - 1, Math.max(0, Math.floor(x - c * pitch))); return Math.min(starts[book + 1] - 1, starts[book] + c * column * rows + row * column + r); },
    destroy() { sizes.disconnect(); theme.disconnect(); },
  };
}

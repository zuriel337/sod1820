// The compositor's case: compartments as large as the letter is frequent (squarified treemap, laid out from the right).
export function typeCaseLayout(items, width, height) {
  const queue = [...items].sort((a, b) => b.count - a.count), scale = width * height / queue.reduce((sum, item) => sum + item.count, 0), out = [];
  let x = 0, y = 0, w = width, h = height, row = [];
  const worst = (list, side) => { const sum = list.reduce((s, i) => s + i.count * scale, 0); return Math.max(...list.map(i => Math.max(side * side * i.count * scale / (sum * sum), sum * sum / (side * side * i.count * scale)))); };
  const flush = () => {
    const sum = row.reduce((s, i) => s + i.count * scale, 0);
    if (w >= h) { const wide = sum / h; let at = y; for (const item of row) { const high = item.count * scale / wide; out.push({ ...item, x, y: at, w: wide, h: high }); at += high; } x += wide; w -= wide; }
    else { const high = sum / w; let at = x; for (const item of row) { const wide = item.count * scale / high; out.push({ ...item, x: at, y, w: wide, h: high }); at += wide; } y += high; h -= high; }
    row = [];
  };
  while (queue.length) { const side = Math.min(w, h); if (!row.length || worst([...row, queue[0]], side) <= worst(row, side)) row.push(queue.shift()); else flush(); }
  flush();
  return out.sort((a, b) => a.index - b.index);
}

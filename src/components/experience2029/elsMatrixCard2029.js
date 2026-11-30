import { TYPEFACE } from "../../lib/designTokens.js";
import { CELL_GAP, fitWindow, freeCellPx, letterPx } from "../../lib/elsMatrixZoom.js";
import { DESIGN_V2_PALETTES } from "../../lib/paletteTokens2029.js";
import { projectFindingColor } from "./elsFindingColors2029.js";

const CARD_CELL_MIN = 26;
const MARGIN = 40;
const HEADER = 112;

// Layout and colors come from the same admitted matrix and Royal tokens as the reader.
// PNG rendering changes neither the corpus nor the window's absolute positions.
export function projectElsMatrixCard(state, theme = "dark") {
  const matrix = state?.matrix;
  if (state?.verification?.state !== "MATCH" || !Array.isArray(matrix?.rows) || !matrix.rows.length
    || !Number.isSafeInteger(matrix.S) || matrix.S < 2 || !Number.isSafeInteger(matrix.cw) || matrix.cw < 1
    || matrix.cw > 256 || matrix.rows.length > 256 || matrix.rows.some(row => typeof row !== "string" || row.length !== matrix.cw)) return null;
  const palette = DESIGN_V2_PALETTES[theme] || DESIGN_V2_PALETTES.dark;
  const marks = new Map();
  for (const mark of matrix.sourceMarks || []) marks.set(mark.i, { ...mark, type: "source" });
  for (const mark of matrix.marks || []) {
    if (!state.ui?.hideMain || mark.type !== "main") marks.set(mark.i, mark);
  }
  const window = fitWindow({ ...matrix, mainCol: state.geometry?.mainCol },
    [...marks.values()].map(mark => ({ i: mark.i, main: mark.type === "main" })));
  const size = freeCellPx(window.cw, 1, { min: CARD_CELL_MIN });
  const stride = size + CELL_GAP;
  const rows = [];
  for (let r = window.r0; r <= window.r1; r++) {
    const row = [];
    for (let c = window.c0; c < window.c0 + window.cw; c++) {
      const i = r * matrix.S + c;
      const mark = marks.get(i);
      const fill = mark?.type === "main" ? palette.matrix.axis
        : mark ? projectFindingColor(mark.color, palette) : null;
      row.push({ i, text: matrix.rows[r - matrix.r0][c - matrix.c0], fill, type: mark?.type || null });
    }
    rows.push(row);
  }
  return {
    title: state.termRaw || state.term, skip: state.axis?.skip,
    rows, window, size, stride, palette,
    width: Math.max(620, 2 * MARGIN + window.cw * stride - CELL_GAP),
    height: HEADER + rows.length * stride - CELL_GAP + MARGIN,
  };
}

export function drawElsMatrixCard(canvas, card, lockup) {
  const ctx = canvas.getContext("2d");
  if (!ctx || !card) return false;
  const { palette, size, stride, width, height, window, rows } = card;
  canvas.width = width;
  canvas.height = height;
  ctx.fillStyle = palette.matrix.surface;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = palette.matrix.frame;
  ctx.fillRect(0, 0, width, 5);
  if (lockup?.naturalWidth && lockup?.naturalHeight) {
    const h = 52, w = h * lockup.naturalWidth / lockup.naturalHeight;
    ctx.drawImage(lockup, MARGIN, 29, w, h);
  }
  ctx.textBaseline = "middle";
  ctx.textAlign = "right";
  ctx.direction = "rtl";
  ctx.fillStyle = palette.matrix.ink;
  ctx.font = `700 37px ${TYPEFACE.display}`;
  ctx.fillText(card.title || "הצופן התנ״כי", width - MARGIN, 44, width - 2 * MARGIN - 76);
  ctx.font = `16px ${TYPEFACE.ui}`;
  if (card.skip) ctx.fillText(`דילוג ${card.skip}`, width - MARGIN, 80);
  ctx.textAlign = "center";
  ctx.font = `600 ${letterPx(size)}px ${TYPEFACE.body}`;
  const left = (width - (window.cw * stride - CELL_GAP)) / 2;
  rows.forEach((row, r) => row.forEach((cell, c) => {
    // Engine columns are displayed in RTL, including their exact marked indices.
    const x = left + (window.cw - 1 - c) * stride, y = HEADER + r * stride;
    if (cell.fill) {
      ctx.fillStyle = cell.fill;
      ctx.fillRect(x, y, size, size);
    }
    ctx.fillStyle = cell.fill ? palette.matrix.onMark : palette.matrix.ink;
    ctx.globalAlpha = cell.fill ? 1 : 0.62;
    if (cell.text) ctx.fillText(cell.text, x + size / 2, y + size / 2 + 1);
    ctx.globalAlpha = 1;
  }));
  return true;
}

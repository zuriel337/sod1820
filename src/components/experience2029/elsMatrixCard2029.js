import { projectElsAxisWords } from "./elsAxisWords2029.js";
import { BRAND_LOCKUP_HERO_2029 } from "../../lib/brandAssets2029.js";
import { publicAuthorName } from "../../lib/publicIdentity.js";
import { MAX_INLINE_LENGTH, inlineMatrixImage } from "../../lib/elsMatrixImage.js";
import { TYPEFACE } from "../../lib/designTokens.js";
import { CELL_GAP, fitWindow, freeCellPx, letterPx } from "../../lib/elsMatrixZoom.js";
import { DESIGN_V2_PALETTES } from "../../lib/paletteTokens2029.js";
import { projectFindingColor } from "./elsFindingColors2029.js";

const CARD_CELL_MIN = 26;
const MARGIN = 40;
const HEADER = 112;

// Layout and colors come from the same admitted matrix and Royal tokens as the reader.
// PNG rendering changes neither the corpus nor the window's absolute positions.
export function projectElsMatrixCard(state, theme = "dark", { publication = false } = {}) {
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
  // Hiding the axis in the interactive workspace does not hide it on the saved card.
  // Reuse only the current verified occurrence, never a second text search.
  const axis = state.axis;
  if (publication && Number.isSafeInteger(axis?.start) && Number.isSafeInteger(axis.skip)
      && ["back", "fwd"].includes(axis.direction) && axis.length > 0 && axis.length <= 256) {
    for (let n = 0; n < axis.length; n++) {
      const i = axis.start + n * axis.skip * (axis.direction === "back" ? -1 : 1);
      marks.set(i, { i, type: "main" });
    }
  }
  const window = fitWindow({ ...matrix, mainCol: state.geometry?.mainCol },
    [...marks.values()].map(mark => ({ i: mark.i, main: mark.type === "main" })),
    undefined, publication ? { minCols: 9 } : undefined);
  const size = freeCellPx(window.cw, 1, { min: CARD_CELL_MIN });
  const stride = size + CELL_GAP;
  const wordTones = new Map();
  for (const word of projectElsAxisWords(state, state.displayTitle, state.axisReading)) {
    for (const index of word.indices) wordTones.set(index, word.tone);
  }
  const rows = [];
  for (let r = window.r0; r <= window.r1; r++) {
    const row = [];
    for (let c = window.c0; c < window.c0 + window.cw; c++) {
      const i = r * matrix.S + c;
      const mark = marks.get(i);
      const fill = mark?.type === "main" ? (!publication && wordTones.get(i)) || palette.matrix.axis
        : mark ? projectFindingColor(mark.color, palette) : null;
      row.push({ i, text: matrix.rows[r - matrix.r0][c - matrix.c0], fill, type: mark?.type || null });
    }
    rows.push(row);
  }
  if (publication && !rows.some(row => row.some(cell => cell.type === "main"))) return null;
  return {
    credit: publication ? (state.authorName && !String(state.authorName).includes("@")
      ? publicAuthorName(state.authorName) : "חוקר ללא שם תצוגה") : null,
    title: state.displayTitle || state.termRaw || state.term, skip: state.axis?.skip,
    rows, window, size, stride, palette,
    width: Math.max(620, 2 * MARGIN + window.cw * stride - CELL_GAP),
    height: HEADER + rows.length * stride - CELL_GAP + MARGIN,
  };
}

export const ELS_SHARE_INVITATION = "חפשו את שמכם בתורה";
const mediaSizes = { opening: 960, mini: 320, library: 720 };

export function drawElsMatrixCard(canvas, card, lockup, format = "download") {
  if (!card) return false;
  if (format === "download") return drawMatrix(canvas, card, lockup, true);
  if (!(format === "share" || format in mediaSizes)) return false;
  const matrix = card.bitmap || document.createElement("canvas");
  if (!card.bitmap && !drawMatrix(matrix, card, null, true, mediaSizes.opening)) return false;
  const context = canvas.getContext("2d");
  if (!context || !matrix.width || !matrix.height) return false;
  if (format !== "share") {
    const ratio = Math.min(1, mediaSizes[format] / Math.max(matrix.width, matrix.height));
    canvas.width = Math.max(1, Math.round(matrix.width * ratio));
    canvas.height = Math.max(1, Math.round(matrix.height * ratio));
    context.drawImage(matrix, 0, 0, canvas.width, canvas.height);
    return true;
  }
  canvas.width = 1200;
  canvas.height = 630;
  const palette = card.palette || DESIGN_V2_PALETTES.dark;
  context.fillStyle = palette.matrix.surface;
  context.fillRect(0, 0, 1200, 630);
  context.strokeStyle = palette.matrix.frame;
  context.lineWidth = 2;
  context.strokeRect(18, 18, 1164, 594);
  const ratio = Math.min(606 / matrix.width, 526 / matrix.height);
  const width = Math.round(matrix.width * ratio), height = Math.round(matrix.height * ratio);
  context.drawImage(matrix, 36 + (606 - width) / 2, 52 + (526 - height) / 2, width, height);
  if (lockup?.naturalWidth) context.drawImage(lockup, 1024, 48, 110, 110 * lockup.naturalHeight / lockup.naturalWidth);
  context.direction = "rtl";
  context.textAlign = "right";
  context.textBaseline = "middle";
  context.fillStyle = palette.matrix.ink;
  context.font = `700 48px ${TYPEFACE.display}`;
  const titleWords = (String(card.title || "").trim() || "הצופן התנ״כי").split(/\s+/u);
  const lines = [""];
  for (const word of titleWords) {
    const last = lines.length - 1;
    const combined = [lines[last], word].filter(Boolean).join(" ");
    if (lines[last] && context.measureText(combined).width > 454) lines.push(word);
    else lines[last] = combined;
  }
  const title = lines.length > 3 ? [lines[0], lines[1], lines.slice(2).join(" ")] : lines;
  title.forEach((line, i) => context.fillText(line, 1134, 219 + i * 55, 454));
  context.font = `500 28px ${TYPEFACE.ui}`;
  if (card.skip) context.fillText(`דילוג ${card.skip}`, 1134, 412);
  if (card.credit) context.fillText(card.credit, 1134, 450, 454);
  context.fillStyle = palette.matrix.axis;
  context.font = `700 35px ${TYPEFACE.display}`;
  context.fillText(ELS_SHARE_INVITATION, 1134, 500, 454);
  context.direction = "ltr";
  context.font = `500 24px ${TYPEFACE.ui}`;
  context.fillText("sod1820.co.il", 1134, 551);
  return true;
}

// Rasterise once. Private records keep a bounded copy on the row, never in gallery.
// The same copy can be used when the public upload was unavailable.
export function encodeMatrixPreview(bitmap) {
  const canvas = document.createElement("canvas");
  for (const size of [720, 480, 320]) {
    const ratio = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    let data = canvas.toDataURL("image/webp", 0.85);
    if (!data.startsWith("data:image/webp;")) data = canvas.toDataURL("image/jpeg", 0.8);
    if (data.length <= MAX_INLINE_LENGTH && inlineMatrixImage(data)) return data;
  }
  return null;
}

export async function createElsPublicationMedia(state, { privateSave = false, shelves = true } = {}) {
  const card = projectElsMatrixCard(state, "dark", { publication: true });
  if (!card) return {};
  const brand = privateSave ? null : new Image();
  if (brand) brand.src = BRAND_LOCKUP_HERO_2029.src;
  await Promise.race([
    Promise.all([brand?.decode().catch(() => {}), document.fonts?.ready]),
    new Promise(resolve => setTimeout(resolve, 1500)),
  ]);
  const bitmap = document.createElement("canvas");
  if (!drawMatrix(bitmap, card, null, true, mediaSizes.opening)) return {};
  if (privateSave) return { inline: encodeMatrixPreview(bitmap) };
  const canvas = document.createElement("canvas");
  const encode = (variant, lockup = null) =>
    drawElsMatrixCard(canvas, { ...card, bitmap }, lockup, variant) ? canvas.toDataURL("image/png") : null;
  return {
    shape: bitmap.toDataURL("image/png"),
    mini: shelves ? encode("mini") : null,
    library: shelves ? encode("library") : null,
    image: encode("share", brand),
    get inline() { return encodeMatrixPreview(bitmap); },
  };
}

function drawMatrix(canvas, card, lockup, withHeader, maximumSide = Infinity) {
  const ctx = canvas.getContext("2d");
  if (!ctx || !card) return false;
  const { palette, size, stride, window, rows } = card;
  const top = withHeader ? HEADER : 14;
  const width = withHeader ? card.width : window.cw * stride - CELL_GAP + 28;
  const height = withHeader ? card.height : top + rows.length * stride - CELL_GAP + 14;
  const scale = Number.isFinite(maximumSide) ? maximumSide / Math.max(width, height) : 1;
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  ctx.scale(canvas.width / width, canvas.height / height);
  ctx.fillStyle = palette.matrix.surface;
  ctx.fillRect(0, 0, width, height);
  if (withHeader) {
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
    ctx.font = `500 23px ${TYPEFACE.ui}`;
    if (card.skip) ctx.fillText(`דילוג ${card.skip}`, width - MARGIN, 82, width * 0.36);
    if (card.credit) {
      ctx.textAlign = "left";
      ctx.fillText(card.credit, MARGIN, 82, width * 0.48);
    }
  } else ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.font = `600 ${letterPx(size)}px ${TYPEFACE.body}`;
  const left = (width - (window.cw * stride - CELL_GAP)) / 2;
  rows.forEach((row, r) => row.forEach((cell, c) => {
    // Engine columns are displayed in RTL, including their exact marked indices.
    const x = left + (window.cw - 1 - c) * stride, y = top + r * stride;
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

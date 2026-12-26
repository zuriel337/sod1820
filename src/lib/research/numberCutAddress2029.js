// The chosen cut of letters in the address of a number page (package 12.3): ?cut=<cells of the whole>.<chosen cells>,
// for example cut=22.3-5.8 = cells 3, 4, 5 and 8 out of 22. Cells are counted in reading order from 0, the same ordinals the
// finding identity uses, so the cut is the same whether the letters are shown as a line, a square or a triangle.
// Only positions are written: never a value. The page calculates again, and a cut that does not fit is refused, not approximated.
import { canonicalCut } from "./gematriaFindingIdentity.js";

const CODE = /^(\d{1,4})((?:\.\d{1,4}(?:-\d{1,4})?)+)$/;
const MAX_CODE = 300;
const MAX_HREF = 1200;                                  // the limit of an address in a saved step (researchPathHref)

export function numberCutCode(ids, cells) {
  if (!Array.isArray(ids) || !Array.isArray(cells)) return null;
  const { ok, cut } = canonicalCut(ids.map(id => cells.findIndex(cell => cell.id === id)), cells.length);
  if (!ok || !cut) return null;                         // an unknown cell, no cut, or all the cells
  const parts = [];
  for (const at of cut) {
    const last = parts.at(-1);
    if (last && last[1] === at - 1) last[1] = at; else parts.push([at, at]);
  }
  const code = [cells.length, ...parts.map(([from, to]) => from === to ? from : `${from}-${to}`)].join(".");
  return code.length <= MAX_CODE ? code : null;
}

// The cut of an address in the terms of the finding identity: which cells, out of how many. null when it is not a cut.
export function numberCutOrdinals(code) {
  const size = Number(typeof code === "string" && code.length <= MAX_CODE && CODE.exec(code)?.[1]);
  const cells = size ? numberCutIds(code, Array.from({ length: size }, (_, id) => ({ id }))) : null;
  return cells && { cut: cells, cellCount: size };
}

// The cell names of this layout, or null when the code belongs to a layout of another size.
export function numberCutIds(code, cells) {
  const match = typeof code === "string" && code.length <= MAX_CODE && CODE.exec(code);
  if (!match || !Array.isArray(cells) || Number(match[1]) !== cells.length) return null;
  const out = [];
  for (const part of match[2].slice(1).split(".")) {
    const [from, to = from] = part.split("-").map(Number);
    if (from > to || to >= cells.length) return null;
    for (let at = from; at <= to; at++) out.push(at);
  }
  const { ok, cut } = canonicalCut(out, cells.length);
  return ok && cut ? cut.map(at => cells[at].id) : null;
}

export function readNumberCut(search) {
  const code = new URLSearchParams(String(search || "")).get("cut");
  return code && code.length <= MAX_CODE && CODE.test(code) ? code : null;
}

// Only the cut changes; everything else in the address stays exactly as it was written. No code removes the cut.
export function withNumberCut(href, code) {
  const [, path, search = "", hash = ""] = /^([^?#]*)(?:\?([^#]*))?(#.*)?$/s.exec(String(href ?? "")) || [];
  if (path === undefined) return href;
  const pairs = search.split("&").filter(pair => pair && !/^cut(?:=|$)/.test(pair));
  const build = extra => path + (pairs.length || extra ? "?" + [...pairs, ...(extra ? [extra] : [])].join("&") : "") + hash;
  const withCut = code ? build("cut=" + code) : null;
  return withCut && withCut.length <= MAX_HREF ? withCut : build(null);
}

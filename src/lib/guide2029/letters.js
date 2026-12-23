// Letter-by-letter view of the REGULAR method only, from the same table the site computes with.
import { GEM, calcGem } from "../gematriaCore.js";

export const cleanHebrew = value => String(value || "")
  .normalize("NFC").replace(/[\u0591-\u05C7]/g, "").replace(/\s+/g, " ").trim();

export const isHebrewExpression = value => {
  const t = cleanHebrew(value);
  return /[א-ת]/.test(t) && /^[א-ת\s״׳"'־-]+$/.test(t);
};

export function letterValues(value) {
  return [...cleanHebrew(value)].map(ch => ({ ch, value: GEM[ch] || 0 }));
}

export { calcGem };

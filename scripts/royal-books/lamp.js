// The studies stand outside the system frame, so the chosen light is set on the document here, with the same shared colours the pages read.
// The way back is a gold lamp in every light, so it keeps the night's gold.
import { DESIGN_V2_PALETTES, resolve2029Palette } from "../../src/lib/paletteTokens2029.js";
import { royalRoomVars } from "../../src/lib/royalRoom2029.js";

const { royalGold, onRoyalGold } = DESIGN_V2_PALETTES.dark;
export function light(preset) {
  const root = document.documentElement; root.dataset.light = preset;
  for (const [name, value] of Object.entries({ ...royalRoomVars(resolve2029Palette(preset)), "--lamp-gold": royalGold, "--lamp-ink": onRoyalGold })) root.style.setProperty(name, value);
}

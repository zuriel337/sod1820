// A PROPOSAL, not a palette. It is read only by the owner preview of the library (royal-foundation-preview.vite.config.mjs).
// Today the Night surfaces in src/lib/paletteTokens2029.js are the warm black-brown that was approved before the palace. The palace ground is blue, and the frame
// writes the palette's values inline, so they win over the palace's own mapping (royalContinuity2029.css) and every shared part stays brown on a blue ground.
// ZURIEL approved the dark sapphire direction in principle (337, 23.12.2026). When this comparison is accepted, these values replace the same keys of the `dark` preset
// there, and this file is deleted. The gold of the borders, Day and Parchment do not change.
import { useSyncExternalStore } from "react";

export const NIGHT_PROPOSAL = Object.freeze({
  pageBg: "#050B1D", card: "#0A1633", cardSoft: "#0F2045", cardRaised: "#142A58",
  cardGrad: "linear-gradient(158deg, #17326A 0%, #0D1E44 44%, #07112A 100%)",
  frame: "#081228", frameSoft: "#0E1C3C",
  inkSoft: "#C9D5E8",
});

let on = false;
const listeners = new Set();
export const setNightProposal = value => { on = Boolean(value); listeners.forEach(tell => tell()); };
export const useNightProposal = () => useSyncExternalStore(tell => { listeners.add(tell); return () => listeners.delete(tell); }, () => on, () => false);

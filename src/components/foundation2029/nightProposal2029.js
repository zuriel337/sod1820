// A PROPOSAL, not a palette. It is read only by the owner preview of the library (royal-foundation-preview.vite.config.mjs).
// Today the Night surfaces in src/lib/paletteTokens2029.js are the warm black-brown that was approved before the palace. The palace ground is blue, and the frame
// writes the palette's values inline, so they win over the palace's own mapping (royalContinuity2029.css) and every shared part stays brown on a blue ground.
// If ZURIEL approves, these values replace the same keys of the `dark` preset there, and this file is deleted. Day and Parchment do not change.
import { useSyncExternalStore } from "react";

export const NIGHT_PROPOSAL = Object.freeze({
  pageBg: "#06112B", card: "#0B1B3E", cardSoft: "#122650", cardRaised: "#16305F",
  cardGrad: "linear-gradient(145deg, #16305F, #0B1B3E)",
  frame: "#0A1734", frameSoft: "#122247",
  border: "rgba(130,186,255,0.20)", borderStrong: "rgba(130,186,255,0.40)",
  inkSoft: "#C8D6E6",
});

let on = false;
const listeners = new Set();
export const setNightProposal = value => { on = Boolean(value); listeners.forEach(tell => tell()); };
export const useNightProposal = () => useSyncExternalStore(tell => { listeners.add(tell); return () => listeners.delete(tell); }, () => on, () => false);

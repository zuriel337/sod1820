// The night the journey stands on: the site's own sapphire, read from the one palette. The journey keeps it in every lighting preset,
// because its drawings are light on dark. No colour of the ground is written here or in a drawing.
import { resolve2029Palette } from "../../../lib/paletteTokens2029.js";
import { royalRoomVars } from "../../../lib/royalRoom2029.js";

const p = resolve2029Palette("dark");
export const NIGHT = Object.freeze({ ground: p.royalGround, deep: p.pageBg, leaf: p.cardRaised, leafDeep: p.card });
export const nightVars = Object.freeze({ ...royalRoomVars(p), "--nj-deep": p.pageBg, "--nj-leaf": p.cardRaised, "--nj-leaf-deep": p.card, "--nj-lift": p.accent });

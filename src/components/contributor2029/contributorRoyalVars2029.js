// The writer family's surfaces as a royal room (337, 24.12.2026): the canonical room roles (royalGround, royalGold, onRoyalGold: night sapphire and lamp gold, parchment and day
// in their own values) through royalRoomVars, and the page's card, soft panel and hairline derived from them. No colour of its own and no old-palette fallback; the ink, the
// accent and the focus ring stay the palette's. Every writer surface (the writer page and the source-catalogue page) reads this one function.
import { royalRoomVars } from "../../lib/palette2029.js";

export const contributorRoyalVars2029 = palette => ({
  ...royalRoomVars(palette),
  "--pc-card": "color-mix(in oklab, var(--royal-ground) 84%, white)",
  "--pc-soft": "color-mix(in oklab, var(--royal-ground) 93%, white)",
  "--pc-border": "color-mix(in oklab, var(--royal-gold) 34%, transparent)",
});

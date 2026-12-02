// PERSONAL_AREA_ROYAL_LOOK_337 (ZURIEL 2.12.2026): the Personal Area has ONE look, ב׳ · royal sapphire and rich gold.
// Decided from the two reviewed alternatives (א׳ brown+gold, ב׳ sapphire+gold); the review switch (?look=a|b, remembered in the browser) is removed.
// Not a second design system and no new colour: the same Royal components (royal2029.css) and the same canonical palette roles (--s29-* via
// SystemFrame2029, resolved per preset Night / Day / Parchment). The attribute data-pa29-look stays on the two existing roots (.pa29 panel,
// .wp-layout pages); the CSS lives in personalLook2029.css and is loaded only with the personal area.
// "Subject to the shared Royal registry": the look only selects existing roles; adding a family hue to royal2029.css is a separate site-level decision.
export const PERSONAL_LOOK = "sapphire";

export function personalLook() {
  return PERSONAL_LOOK;
}

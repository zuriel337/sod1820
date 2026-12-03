import assert from "node:assert/strict";
import { DESIGN_V2_PALETTES, NUMBER_ROYAL_NIGHT_V2, resolve2029Palette } from "../src/lib/palette2029.js";
import { findingColorChoices, projectFindingColor } from "../src/components/experience2029/elsFindingColors2029.js";

// Design V2 §4: the same semantic roles in Day, Parchment and Night.
const SPEC = {
  light: { accent: "#315DD5", accentText: "#2454B8", accentSecondary: "#7249A5", accentDiscovery: "#086C70", ink: "#172B46" },
  parchment: { accent: "#315DD5", accentText: "#284E9F", accentSecondary: "#764B87", accentDiscovery: "#176965", ink: "#312B23" },
  dark: { accent: "#315DD5", accentText: "#A8C7FF", accentSecondary: "#C2A8FA", accentDiscovery: "#69DED7", ink: "#F5F5F0" },
};
for (const [preset, roles] of Object.entries(SPEC)) {
  for (const [role, value] of Object.entries(roles)) assert.equal(DESIGN_V2_PALETTES[preset][role].toUpperCase(), value, `${preset}.${role}`);
}
const night = DESIGN_V2_PALETTES.dark;
assert.equal(night.focusRing.toUpperCase(), night.accentDiscovery.toUpperCase(), "focus follows the discovery role in every preset");
assert.equal(DESIGN_V2_PALETTES.light.focusRing.toUpperCase(), DESIGN_V2_PALETTES.light.accentDiscovery.toUpperCase());
assert.equal(night.onAccent.toUpperCase(), "#FFFFFF");
// The approved warm black-brown atmosphere and Crown gold identity are untouched.
assert.equal(night.pageBg, "#0B0907");
assert.equal(night.card, "#17120E");
assert.equal(night.brandGold, "#F9BA3F");
assert.equal(night.brandSapphire, "#1957D9");
assert.match(night.border, /212,175,55/);

// WCAG contrast of the Night text roles on the Night card (relative luminance).
const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
for (const role of ["accentText", "accentSecondary", "accentDiscovery", "ink", "inkSoft"]) assert.ok(ratio(night[role], night.card) >= 4.5, `${role} on Night card`);
assert.ok(ratio(night.onAccent, "#315DD5") >= 4.5, "white on the royal-blue action fill");

// Finding colors saved with the former Night role values keep exactly the slots they had.
const choices = findingColorChoices(night);
assert.equal(projectFindingColor("#D4AF37", night), choices[0].color);
assert.equal(projectFindingColor("#d3b88e", night), choices[1].color);
assert.equal(projectFindingColor("#E3B77D", night), choices[2].color);
assert.equal(projectFindingColor("#F9BA3F", night), choices[3].color, "Brand gold still maps to its slot");
// Design V2 §6.1 "Royal Sapphire" (ZURIEL 3.12.2026): the Number scope (number page, phrase page, number drawer) at Night only.
const nf = resolve2029Palette("dark", "number_focus");
assert.equal(nf.environmentRole, "number_focus");
const REF = { pageBg: "#0B1220", card: "#101D33", accentSelected: "#30201C", brandGold: "#D4AF37", heroNum: "#F6E27A", accent: "#254779", ink: "#E5E7EB", accentBtnBorder: "#D4AF37" };
for (const [role, value] of Object.entries(REF)) assert.equal(nf[role].toUpperCase(), value, `Number Night ${role}`);
// Soft roles are mixes of the reference roles, not new hues: #254779 26% over #101D33 and #E5E7EB 76% over #0B1220.
const mixHex = (a, b, pct) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * pct + parseInt(b.slice(i, i + 2), 16) * (1 - pct)).toString(16).padStart(2, "0")).join("").toUpperCase();
assert.equal(nf.cardSoft.toUpperCase(), mixHex("#254779", "#101D33", 0.26), "cardSoft is the sapphire mix");
assert.equal(nf.inkSoft.toUpperCase(), mixHex("#E5E7EB", "#0B1220", 0.76), "inkSoft is the pearl mix");
// The scope never touches the frame, the world/verification roles, the focus ring or Raziel violet.
for (const role of ["frame", "frameSoft", "accentDiscovery", "focusRing", "accentSecondary", "successText", "dangerText", "brandSapphire", "warmAccent"]) assert.equal(nf[role], night[role], `Number Night keeps ${role}`);
// Day and Parchment keep their own palettes: the Number scope only adds two roles that resolve to their existing look.
for (const preset of ["light", "parchment"]) {
  const scoped = resolve2029Palette(preset, "number_focus");
  for (const [role, value] of Object.entries(DESIGN_V2_PALETTES[preset])) assert.deepEqual(scoped[role], value, `${preset}.${role} unchanged by the Number scope`);
  assert.equal(scoped.accentSelected, DESIGN_V2_PALETTES[preset].cardSoft);
}
// The default and research-lab resolutions are unchanged.
assert.equal(resolve2029Palette("dark"), DESIGN_V2_PALETTES.dark);
assert.equal(resolve2029Palette("dark", "research_lab").pageBg, "#0B0907");
// Contrast: text roles >= 4.5 on every Number surface; the primary label on its fill; the gold on the selected surface.
for (const surface of [nf.pageBg, nf.card, nf.cardSoft]) for (const role of ["ink", "inkSoft", "heroNum", "brandGold", "accentText"]) assert.ok(ratio(nf[role], surface) >= 4.5, `Number ${role} on ${surface}`);
assert.ok(ratio(nf.onAccent, nf.accent) >= 4.5, "pearl label on the royal-blue fill");
assert.ok(ratio(nf.brandGold, nf.accentSelected) >= 4.5 && ratio(nf.ink, nf.accentSelected) >= 4.5, "text on the royal-brown selected surface");
// #254779 is below 3:1 against the page and the surface, so the primary action MUST carry the gold hairline (WCAG 1.4.11) and no gold text sits on it.
assert.ok(ratio(nf.accent, nf.pageBg) < 3 && ratio(nf.accent, nf.card) < 3, "the royal-blue fill alone is not a visible boundary (premise of the hairline rule)");
assert.ok(ratio(nf.accentBtnBorder, nf.pageBg) >= 3 && ratio(nf.accentBtnBorder, nf.card) >= 3, "the gold hairline carries the primary boundary");
assert.ok(ratio(nf.brandGold, nf.accent) < 4.5, "gold text on the royal-blue fill is forbidden (4.43:1)");
assert.equal(NUMBER_ROYAL_NIGHT_V2.accentSelected, "#30201C");
assert.ok(ratio(nf.accentSelected, nf.card) < 1.2, "the royal-brown role is a surface tint, never a boundary or text colour");
console.log("design v2 palette roles: PASS");
